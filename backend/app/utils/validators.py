import ipaddress


def normalize_ip_address(value: str) -> str:
    try:
        return str(ipaddress.ip_address(value))
    except ValueError as error:
        raise ValueError("Invalid IP address") from error
