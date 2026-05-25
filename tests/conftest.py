"""pytest paylaşılan fixture'lar — gerçek config sabitlerini test'lere taşır.

Testler config.EARLY_WARNING'i doğrudan kullanır (kopya eşik DEĞİL) — böylece
config değişirse test davranış-kilidi gerçek sabitlerle çalışır. Bu, "config = tek
doğruluk kaynağı" ilkesinin test tarafındaki yansımasıdır.
"""
import pytest

import config as _config


@pytest.fixture(scope="session")
def config():
    """Proje config modülü (PROJECT_ROOT anchor zaten import-time çözülür)."""
    return _config


@pytest.fixture(scope="session")
def ew(config):
    """config.EARLY_WARNING alarm eşik/ağırlık sözlüğü."""
    return config.EARLY_WARNING
