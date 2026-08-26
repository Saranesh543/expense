import os
import json

transcript_path = r"C:\Users\saran\.gemini\antigravity-ide\brain\0895892a-4783-4a3b-9476-5514ed3be566\.system_generated\logs\transcript_full.jsonl"

for target_file in ['LineChart.tsx', 'SpendingTrendCard.tsx']:
    last_content = None
    if not os.path.exists(transcript_path):
        print(f"Transcript not found: {transcript_path}")
        continue
    with open(transcript_path, 'r', encoding='utf-8') as f:
        for line in f:
            try:
                data = json.loads(line)
                if 'tool_calls' in data:
                    for tc in data['tool_calls']:
                        if tc['function']['name'] == 'default_api:write_to_file':
                            args = tc['function'].get('arguments', {})
                            if isinstance(args, str):
                                try:
                                    args = json.loads(args)
                                except:
                                    continue
                            target = args.get('TargetFile', '')
                            if target_file in target:
                                last_content = args.get('CodeContent', '')
            except Exception as e:
                pass
    if last_content:
        out_path = os.path.join(r"c:\Users\saran\OneDrive\Desktop\expense\scratch", target_file + ".bak")
        with open(out_path, 'w', encoding='utf-8') as f:
            f.write(last_content)
        print(f"Recovered {target_file} to {out_path}")
    else:
        print(f"Could not find {target_file}")
