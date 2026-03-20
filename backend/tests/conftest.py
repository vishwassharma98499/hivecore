"""
Pytest configuration: set anyio backend to asyncio for all async tests.
"""

import pytest


@pytest.fixture(scope="session")
def anyio_backend():
    return "asyncio"
