import os
import json

transcript_path = r"C:\Users\saran\OneDrive\Desktop\expense\scratch\transcript_full.jsonl"
out_path = r"C:\Users\saran\OneDrive\Desktop\expense\scratch\linechart_calls.json"

results = []

with open(transcript_path, 'r', encoding='utf-8') as f:
    for line in f:
        try:
            data = json.loads(line)
            if 'tool_calls' in data:
                for tc in data['tool_calls']:
                    args = tc.get('function', {}).get('arguments', '')
                    if isinstance(args, str):
                        if 'LineChart.tsx' in args or 'SpendingTrendCard.tsx' in args:
                            results.append(tc)
                    elif isinstance(args, dict):
                        if 'LineChart.tsx' in str(args) or 'SpendingTrendCard.tsx' in str(args):
                            results.append(tc)
        except Exception as e:
            pass

with open(out_path, 'w', encoding='utf-8') as f:
    json.dump(results, f, indent=2)
print(f"Found {len(results)} tool calls")
