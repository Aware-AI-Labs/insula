# Insula

**An experimental assistant that runs in your browser.** Aware AI Labs · December 2026

[Open chat](https://insula-aware.vercel.app/) · [Read the study](https://insula-aware.vercel.app/research) · [Download weights](https://github.com/Aware-AI-Labs/insula/releases/tag/v0.1.0) · [Model card](MODEL_CARD.md)

<img src="demo.png" width="300" align="right" alt="A real Edge mobile simulation answering a question locally">

Ask for a game to play a locally built arcade game. Ask for a chart to inspect your score, or paste your own numbers. Ask a question to stream an answer on your device. For a data workflow, ask for Japan’s population, add a three-year moving average, then ask for an interactive app. The chart, CSV and portable HTML use the same observations. The last three values in the published snapshot average **124,539,003.33 people**. The graph comes from the World Bank, with a source link on the chart.

The default is Liquid AI’s unmodified **LFM2.5-350M**. The WebGPU graph and parameters total 255.15 MB. The CPU fallback needs 481.20 MB and is slow. Allow extra space for the tokenizer, runtime and browser cache. Local inference worked offline after the first download in Edge. The test used a simulated phone viewport on a desktop. Physical phones still need testing.

**Use caution.** This build can invent details and missed the quality floor. The original beat our tuned challengers. We do not claim a new foundation model or a benchmark record.

<br clear="right">

## Run it

Node 22 and a modern browser with enough memory are recommended. From this repository run

```sh
cd site
npm ci --ignore-scripts
npm run build
python -m http.server 8793 --bind 127.0.0.1 --directory public
```

Open http://127.0.0.1:8793/ and wait for the first answer before disconnecting. Append ?cpu to force WASM. Search runs automatically over 1,046 World Bank series and selected live public feeds. The USGS magnitude 2.5+ daily feed and Hacker News top 20 are the news sources. This is limited coverage. The browser requests fixed source URLs and ranks headlines locally. Chat text stays in your tab. Editing a chart app uses validated JSON settings in a sandboxed preview. Arbitrary generated JavaScript is never run automatically.

### Command line and Python

In a separate Python 3.12 environment run

```sh
python -m pip install torch==2.8.0 transformers==5.5.0
python cli.py "What is the capital of Italy?"
```

The CLI downloads the original 709 MB BF16 checkpoint on first use. Run without arguments for a conversation. For Python use

```python
from cli import ask
turns = []
ask("My boat is named Kite.", turns)
ask("What is my boat called?", turns)
```

## Results

| Model | Native | Q4F16 | Q4F32 |
| --- | ---: | ---: | ---: |
| LFM2.5-350M | 14 | 12 | 9 |
| LFM2-350M | 9 | 9 | — |
| SmolLM2 360M | 7 | 5 | — |
| SmolLM2 135M | 4 | 4 | — |
| Falcon H1 Tiny 90M | 3 | — | — |

Counts out of 24 local checks. Exports were scored in Node. The 18/24 floor also required family minima. A keyword match can overlook hallucinations. Read [the protocol](protocol.md), [full transcripts](results), [device measurements](browser.json), [CPU measurements](fallback.json) and [research notes](RESEARCH.md). Nine training runs cost $0 in cloud services. Electricity was not metered.

## Reproduce and verify

- Run `python suite.py` to rescore saved answers without downloading weights. Run `python -m unittest` to test the grading and time-series data.
- On Windows with Python 3.12, NVIDIA drivers and free disk space, run `powershell -File .\launch.ps1` for the bounded training queue. Use the clean-run instructions in RESEARCH.md to regenerate evaluations. See STATUS.md for sampled temperature and disk logs. The launcher cannot run concurrently with the official worker.
- With the local site running and Edge installed, run `npm install --no-save playwright` in the repository root and `node ux.cjs` for the browser workflow.
- Verify the archive with `sha256sum -c SHA256SUMS`. Inside the zip, run the same command for individual files. Keep the graph and its external data together. The web app uses pinned upstream files, so the zip is optional.
- [License for code](LICENSE) · [Model license](site/model-license.txt) · [World Bank data terms](https://data.worldbank.org/summary-terms-of-use). Upstream model files and data retain their own terms.

