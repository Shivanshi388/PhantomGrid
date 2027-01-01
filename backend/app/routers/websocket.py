from fastapi import APIRouter, Depends, WebSocket, WebSocketDisconnect, HTTPException, status

from app.core.auth import require_roles
from app.core.websocket_auth import (
    TOKEN_LIFETIME,
    create_websocket_token,
    verify_websocket_token,
)
from app.core.websocket_manager import manager

router = APIRouter(tags=["Live Alerts"])


@router.post("/ws/token")
def issue_websocket_token(
    admin=Depends(require_roles("Admin")),
):
    token = create_websocket_token()

    if not token:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="WebSocket authentication is not configured",
        )

    return {
        "success": True,
        "token": token,
        "expires_in": TOKEN_LIFETIME,
    }


@router.websocket("/ws/alerts")
async def websocket_alerts(websocket: WebSocket):
    protocols = websocket.scope.get("subprotocols", [])
    auth_protocol = next(
        (item for item in protocols if item.startswith("pg-auth.")),
        None,
    )

    token = auth_protocol.removeprefix("pg-auth.") if auth_protocol else ""

    if not verify_websocket_token(token):
        await websocket.close(code=1008)
        return

    await manager.connect(websocket, subprotocol="phantomgrid")

    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)
