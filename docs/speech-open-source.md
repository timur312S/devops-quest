# Speech components and provenance

| Component | Pinned version | License | Use |
| --- | --- | --- | --- |
| [whisper.cpp](https://github.com/ggml-org/whisper.cpp) | v1.9.6 / 96ec4d9823e9d0211944172da35f9f29134af990 | MIT; text in licenses/whisper.cpp-MIT.txt | Local native English transcription |
| [Harper](https://github.com/Automattic/harper) / harper.js | 3.2.0, npm lockfile integrity | Apache-2.0; text in licenses/harper-Apache-2.0.txt | Local Wasm spelling/grammar suggestions |
| [ggml base.en](https://huggingface.co/ggerganov/whisper.cpp) | SHA256 a03779c86df3323075f5e796cb2ce5029f00ec8869eee3fdfb897afe36c6d002 | Upstream converted OpenAI Whisper model; see upstream model card | English-only weights, installed separately |

We reuse engines rather than copy their application interfaces. Downloaded source,
compiler, weights, recordings and transcripts are excluded from Git and portable
source archives. The app adapter, Russian explanations, UI and audio conversion are
project code. Source licenses accompany the adapter; upstream code retains its own
copyright. The project does not claim to have trained Whisper or built Harper.

The optional setup script checks the source revision and model digest before use.
It uses official GitHub, PyPI and upstream Hugging Face model URLs. Ordinary startup
does not install dependencies or download models. No third-party ASR API is called.
