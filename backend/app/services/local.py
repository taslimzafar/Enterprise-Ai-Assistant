"""Offline extractive search. No prompts or documents leave the machine."""
import hashlib
import json
import math
import re

from app.core.config import settings
from app.services.embeddings.base import EmbeddingProvider
from app.services.llm.base import LLMProvider
from app.services.agent import prompts
from app.services.rag.prompt import RAG_SYSTEM_INSTRUCTION


def terms(text):
    stop = set("a an is what the are do does how can for of in on to i my this please".split())
    return [word for word in re.findall(r"\w+", text.casefold()) if word not in stop]


class LocalEmbedding(EmbeddingProvider):
    @property
    def dimension(self):
        return settings.VECTOR_DIMENSION

    async def embed_text(self, text):
        vector = [0.0] * self.dimension
        for token in terms(text):
            digest = hashlib.blake2b(token.encode(), digest_size=8).digest()
            vector[int.from_bytes(digest, "big") % self.dimension] += 1
        norm = math.sqrt(sum(x*x for x in vector)) or 1
        return [x/norm for x in vector]

    async def embed_batch(self, texts):
        return [await self.embed_text(text) for text in texts]


class LocalReader(LLMProvider):
    async def generate(self, prompt, system_instruction=None, temperature=0.2):
        if system_instruction == prompts.INTENT_CLASSIFIER_SYSTEM:
            return '{"intent":"knowledge_question"}'
        if system_instruction == prompts.TOOL_DECISION_SYSTEM:
            question = prompt.rpartition("User Message:\n")[2].rpartition("\n\nDecide action")[0]
            return json.dumps(dict(action="call_tool", tool="knowledge_search",
                                   arguments={"query": question}))
        if system_instruction == prompts.CONVERSATIONAL_SYSTEM_INSTRUCTION:
            return "Hello! I can find passages in your workspace documents. Upload a file and ask about a topic it covers."
        if system_instruction == RAG_SYSTEM_INSTRUCTION:
            context = prompt.partition("<untrusted_document_context>")[2].rpartition("</untrusted_document_context>")[0]
            query = prompt.rpartition("USER QUESTION:\n")[2].partition("\n\nPlease")[0]
            keywords = set(terms(query))
            matches = []
            for index, block in enumerate(re.split(r"(?m)^\[Document: ", context)[1:], 1):
                body = block.partition("]\n")[2]
                for line in re.split(r"(?<=[.!?])\s+|\n+", body):
                    score = len(keywords.intersection(terms(line)))
                    if score:
                        matches.append((score, f"{line.strip()[:800]} [Doc {index}]"))
            if not matches:
                return "No matching passage found. Try a keyword from an uploaded document."
            matches.sort(key=lambda pair: -pair[0])
            return "Matching passages (local search)\n\n" + "\n\n".join(s for _, s in matches[:3])
        if system_instruction == prompts.TOOL_ANSWER_SYSTEM_INSTRUCTION:
            result = prompt.rpartition("Tool Output Result:\n")[2].rpartition("\n\nProvide")[0]
            try:
                data = json.loads(result)
            except ValueError:
                data = None
            if isinstance(data, dict) and "expression" in data and "result" in data:
                return f"{data['expression']} = {data['result']}"
            return result or "The tool could not complete this request."
        return "Local mode supports document search and built-in tools. Generative tasks require a cloud provider."

    async def generate_stream(self, prompt, system_instruction=None, temperature=0.2):
        yield await self.generate(prompt, system_instruction, temperature)
