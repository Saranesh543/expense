import os
import glob
import json

base_dir = r"C:\Users\saran\.gemini\antigravity-ide\brain"
transcripts = glob.glob(os.path.join(base_dir, "*", ".system_generated", "logs", "transcript_full.jsonl"))

latest_linechart = None
latest_spending = None

for t in transcripts:
    try:
        with open(t, 'r', encoding='utf-8') as f:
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
                                if 'expense' in target.lower():
                                    if 'LineChart.tsx' in target:
                                        latest_linechart = args.get('CodeContent', '')
                                    elif 'SpendingTrendCard.tsx' in target:
                                        latest_spending = args.get('CodeContent', '')
                except Exception:
                    pass
    except Exception:
        pass

if latest_linechart:
    with open(r"c:\Users\saran\OneDrive\Desktop\expense\scratch\LineChart_recovered.tsx", 'w', encoding='utf-8') as f:
        f.write(latest_linechart)
    print("Recovered LineChart.tsx")
if latest_spending:
    with open(r"c:\Users\saran\OneDrive\Desktop\expense\scratch\SpendingTrendCard_recovered.tsx", 'w', encoding='utf-8') as f:
        f.write(latest_spending)
    print("Recovered SpendingTrendCard.tsx")
