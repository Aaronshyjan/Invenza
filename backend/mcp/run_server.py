from backend.app import service
from backend.mcp.server import build_mcp_server

if __name__ == '__main__':
    build_mcp_server(service).run(transport='stdio')
