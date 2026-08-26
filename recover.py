import os
import json
import ast
import re
import sys

def apply_write(args):
    target = args.get('TargetFile')
    content = args.get('CodeContent', '')
    if target and target.startswith('c:\\Users\\saran\\OneDrive\\Desktop\\expense'):
        os.makedirs(os.path.dirname(target), exist_ok=True)
        with open(target, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f"Wrote {target}")

def apply_replace(args):
    target = args.get('TargetFile')
    start = args.get('StartLine')
    end = args.get('EndLine')
    content = args.get('ReplacementContent', '')
    if target and os.path.exists(target):
        with open(target, 'r', encoding='utf-8') as f:
            lines = f.read().split('\n')
        # 1-indexed
        lines = lines[:start-1] + content.split('\n') + lines[end:]
        with open(target, 'w', encoding='utf-8') as f:
            f.write('\n'.join(lines))
        print(f"Replaced {target}:{start}-{end}")

def apply_multi_replace(args):
    target = args.get('TargetFile')
    chunks = args.get('ReplacementChunks', [])
    if target and os.path.exists(target):
        with open(target, 'r', encoding='utf-8') as f:
            lines = f.read().split('\n')
        
        # apply chunks in reverse order of start line to avoid shifting issues
        chunks.sort(key=lambda x: x['StartLine'], reverse=True)
        for chunk in chunks:
            start = chunk.get('StartLine')
            end = chunk.get('EndLine')
            content = chunk.get('ReplacementContent', '')
            lines = lines[:start-1] + content.split('\n') + lines[end:]
            
        with open(target, 'w', encoding='utf-8') as f:
            f.write('\n'.join(lines))
        print(f"Multi-replaced {target}")

transcripts = [
    r"C:\Users\saran\.gemini\antigravity-ide\brain\92d44bf2-7f08-454d-80fd-cdfb89d3d13c\.system_generated\logs\transcript_full.jsonl",
    r"C:\Users\saran\.gemini\antigravity-ide\brain\91a175b4-c3ab-49c4-ab92-8283b639e93a\.system_generated\logs\transcript_full.jsonl",
    r"C:\Users\saran\.gemini\antigravity-ide\brain\2f7f3e0d-1a3c-4276-92df-7ccacf4256e9\.system_generated\logs\transcript_full.jsonl"
]

for tpath in transcripts:
    if not os.path.exists(tpath):
        continue
    with open(tpath, 'r', encoding='utf-8') as f:
        for line in f:
            try:
                data = json.loads(line)
            except:
                continue
            if data.get('type') == 'PLANNER_RESPONSE':
                calls = data.get('tool_calls', [])
                for call in calls:
                    name = call.get('name')
                    args = call.get('arguments', {})
                    try:
                        if name == 'write_to_file':
                            apply_write(args)
                        elif name == 'replace_file_content':
                            apply_replace(args)
                        elif name == 'multi_replace_file_content':
                            apply_multi_replace(args)
                    except Exception as e:
                        print(f"Error {name} on {args.get('TargetFile')}: {e}")
