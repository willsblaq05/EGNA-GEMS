import pytest

from app.core.exceptions import DatabaseNotReadyError
from app.db.session import ping


class DisconnectedSession:
    def execute(self, statement):
        raise OSError("simulated connection failure")


def test_ping_translates_connection_failure_to_domain_error():
    with pytest.raises(DatabaseNotReadyError):
        ping(DisconnectedSession())
