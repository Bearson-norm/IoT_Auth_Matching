import requests

url = "https://foomx.odoo.com/web/dataset/call_kw/mrp.production/search_read"
headers = {
    "Content-Type": "application/json",
    "Cookie": "cookies.txt; session_id=b921b72bbb45f74116f4e9d5773050f53bf00da8; session_id=6db7338ea468b85f725c1ee8c94a3be67d32dafb"
}
data = {
    "jsonrpc": "2.0",
    "method": "call",
    "params": {
        "model": "mrp.production",
        "method": "search_read",
        "args": [],
        "kwargs": {
            "fields": ["id", "name", "product_id", "product_qty", "product_uom_id", 
                      "initial_qty_target", "note", "group_worker", "date_start", 
                      "date_finished", "date_deadline", "state", "origin", "create_date"],
            "limit": 10,
            "offset": 0
        }
    }
}

response = requests.post(url, json=data, headers=headers)
print(response.json())