"""Backend extensions registry.

Phase 2 deliberately excludes database engines and external API clients.
Phase 3+ will initialize SQLAlchemy / migrations / auth extensions here.
"""

from backend.stores.memory_store import InMemoryStore

store = InMemoryStore()
