import math
from typing import List, Optional
import numpy as np
from sklearn.decomposition import TruncatedSVD
from sklearn.feature_extraction.text import TfidfVectorizer

from app.core.config import get_settings


class SemanticEngine:
    """
    Unified semantic embedding and similarity engine.
    Uses Sentence Transformers when installed & enabled; otherwise falls back to
    a 384-dimensional TF-IDF + SVD dense semantic projection via scikit-learn.
    """

    TARGET_DIM = 384

    def __init__(self) -> None:
        settings = get_settings()
        self.backend_name = "tfidf_svd_384"
        self._st_model = None
        self._vectorizer: Optional[TfidfVectorizer] = None
        self._svd: Optional[TruncatedSVD] = None
        self._is_fitted = False

        if settings.EMBEDDING_BACKEND in ("auto", "sentence-transformers"):
            try:
                from sentence_transformers import SentenceTransformer  # type: ignore

                self._st_model = SentenceTransformer(settings.SENTENCE_TRANSFORMER_MODEL)
                self.backend_name = f"sentence-transformers:{settings.SENTENCE_TRANSFORMER_MODEL}"
            except Exception:
                self._st_model = None

    def fit_corpus(self, documents: List[str]) -> None:
        if self._st_model is not None:
            self._is_fitted = True
            return

        cleaned = [doc.strip() for doc in documents if doc and doc.strip()]
        if not cleaned:
            cleaned = ["official statistics survey design python sql data governance"]

        self._vectorizer = TfidfVectorizer(
            ngram_range=(1, 2),
            stop_words="english",
            min_df=1,
            max_features=4096,
        )
        tfidf_matrix = self._vectorizer.fit_transform(cleaned)
        n_samples, n_features = tfidf_matrix.shape
        n_components = min(self.TARGET_DIM, max(2, min(n_samples - 1, n_features - 1)))
        if n_components >= 2 and n_samples >= 3:
            self._svd = TruncatedSVD(n_components=n_components, random_state=42)
            self._svd.fit(tfidf_matrix)
        else:
            self._svd = None
        self._is_fitted = True

    def encode(self, text: str) -> List[float]:
        text = (text or "").strip()
        if not text:
            return [0.0] * self.TARGET_DIM

        if self._st_model is not None:
            vec = self._st_model.encode(text, normalize_embeddings=True)
            arr = [float(x) for x in vec]
            return self._pad_or_truncate(arr)

        if not self._is_fitted or self._vectorizer is None:
            self.fit_corpus([text])

        vec_sparse = self._vectorizer.transform([text])
        if self._svd is not None:
            dense = self._svd.transform(vec_sparse)[0]
        else:
            dense = vec_sparse.toarray()[0]

        padded = self._pad_or_truncate(dense.tolist())
        return self._l2_normalize(padded)

    def _pad_or_truncate(self, vec: List[float]) -> List[float]:
        if len(vec) >= self.TARGET_DIM:
            return vec[: self.TARGET_DIM]
        return vec + [0.0] * (self.TARGET_DIM - len(vec))

    @staticmethod
    def _l2_normalize(vec: List[float]) -> List[float]:
        norm = math.sqrt(sum(v * v for v in vec))
        if norm == 0.0:
            return vec
        return [float(v / norm) for v in vec]

    @staticmethod
    def cosine_similarity(vec_a: Optional[List[float]], vec_b: Optional[List[float]]) -> float:
        if not vec_a or not vec_b:
            return 0.0
        a = np.asarray(vec_a, dtype=np.float32)
        b = np.asarray(vec_b, dtype=np.float32)
        min_len = min(len(a), len(b))
        if min_len == 0:
            return 0.0
        a = a[:min_len]
        b = b[:min_len]
        denom = float(np.linalg.norm(a) * np.linalg.norm(b))
        if denom == 0.0:
            return 0.0
        sim = float(np.dot(a, b) / denom)
        return max(0.0, min(1.0, sim))


_semantic_engine_instance: Optional[SemanticEngine] = None


def get_semantic_engine() -> SemanticEngine:
    global _semantic_engine_instance
    if _semantic_engine_instance is None:
        _semantic_engine_instance = SemanticEngine()
    return _semantic_engine_instance
