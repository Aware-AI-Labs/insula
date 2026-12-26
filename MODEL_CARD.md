# Insula research preview · December 2026

Insula is an interface and evaluation study from Aware AI Labs. The selected language model is **Liquid AI LFM2.5-350M**. We did not pretrain or modify the selected model. The [Q4F16 export](https://huggingface.co/onnx-community/LFM2.5-350M-ONNX/tree/7dd4999565b0342c381ba90a3d8fc467d6df19c4) is redistributed unchanged with its tokenizer and template. Its two weight files match Liquid AI’s published SHA-256 digests. Keep the graph and external data together under onnx/. Native [BF16](https://huggingface.co/LiquidAI/LFM2.5-350M/tree/9921cd4d82c0e3986887aa4b376f9446729ef8a3) and [CPU export](https://huggingface.co/LiquidAI/LFM2.5-350M-ONNX/tree/d11593fd9eb408e322667926656598896c2d5ff9) use the same underlying checkpoint.

The LFM Open License v1.0 applies to weights and associated model files. See LICENSE inside the archive or site/model-license.txt in the repository. Commercial use has a revenue threshold. Review sections 4 and 5 before redistribution or commercial use. Liquid AI does not sponsor this project.

## Intended use

Personal noncommercial experiments in English, with independent checking. The UI truncates chat to recent turns and generates at most 768 tokens per segment with a Continue control. The simplest supported GPU path requires shader-f16. WASM uses Q4F32. A cold load requires network access. The host may evict cached data. The tool layer uses public World Bank snapshots, USGS earthquake data and Hacker News and fetches fixed source URLs. Source operators can see network metadata and which series was fetched. No inference endpoint is used.

## Limitations

Native BF16 passed 14 of 24 local checks, Q4F16 passed 12, and Q4F32 passed 9 in Node. No variant cleared our floor. The suite is small, English-only and sensitive to formatting. The model may claim knowledge of personal information it does not possess, give false details about real people, produce unsafe code or reason incorrectly. Never rely on it for consequential decisions. Review any code independently. Study results do not establish a record. No physical phone validation yet.

