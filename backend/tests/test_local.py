from app.services.local import LocalEmbedding, LocalReader
from app.services.agent.prompts import TOOL_ANSWER_SYSTEM_INSTRUCTION, format_tool_answer_prompt
from app.services.rag.prompt import RAG_SYSTEM_INSTRUCTION, format_rag_prompt


async def test_local_rank_and_source():
    reader = LocalReader()
    context = ("[Document: travel.txt, Chunk: 0, DocID: a]\nTravel requires approval.\n"
               "[Document: policy.txt, Chunk: 0, DocID: b]\nEmployees have 27 days of leave.")
    answer = await reader.generate(format_rag_prompt("annual leave", context), RAG_SYSTEM_INSTRUCTION)
    assert "27 days of leave. [Doc 2]" in answer
    assert "Travel" not in answer
    missing = await reader.generate(format_rag_prompt("meal vouchers", context), RAG_SYSTEM_INSTRUCTION)
    assert "No matching passage" in missing


async def test_local_vectors():
    embedder = LocalEmbedding()
    first, second = await embedder.embed_batch(["Annual Leave", "leave annual"])
    assert first == second
    assert len(first) == embedder.dimension
    assert abs(sum(x*x for x in first) - 1) < 1e-6


async def test_local_calculator_response():
    prompt = format_tool_answer_prompt("Calculate 25 * 4", "calculator", {},
                                       {"expression": "25 * 4", "result": 100})
    answer = await LocalReader().generate(prompt, TOOL_ANSWER_SYSTEM_INSTRUCTION)
    assert answer == "25 * 4 = 100"
