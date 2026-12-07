import sys, json
CSS = """
*{box-sizing:border-box;margin:0}
body{width:1440px;height:810px;background:#f5f7fb;font-family:'Inter','Helvetica Neue',Arial,sans-serif;color:#1c2540;position:relative;overflow:hidden}
.top{position:absolute;top:26px;left:34px;right:34px;display:flex;justify-content:space-between;font-size:15px;font-weight:700;color:#6b7390;letter-spacing:.5px}
.c{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;text-align:center}
h1{font-size:92px;font-weight:800}h2{font-size:64px;font-weight:800}
.sub{font-size:34px;color:#6b7390}.pill{background:#e4ebfb;color:#2f5fe0;font-weight:700;font-size:28px;padding:12px 34px;border-radius:40px}
.btn{background:#2f5fe0;color:#fff;font-weight:700;font-size:30px;padding:18px 44px;border-radius:40px}
.icon{width:150px;height:150px;border-radius:36px;background:#dfe8fb;display:flex;align-items:center;justify-content:center;font-size:80px}
.row{display:flex;gap:34px;align-items:center}
.card{background:#fff;border-radius:26px;box-shadow:0 8px 28px #2f5fe01a;padding:30px 36px;font-size:30px;font-weight:700;min-width:250px}
.card small{display:block;font-size:22px;color:#6b7390;font-weight:600;margin-top:10px}
.free{background:#dff6ea;color:#1f9d63;font-weight:800;font-size:30px;padding:10px 34px;border-radius:40px}
.blue{color:#2f5fe0}.green{color:#1f9d63}
.bar{height:22px;border-radius:12px;margin:12px 0}
.arrow{font-size:60px;color:#2f5fe0}
.chk{width:110px;height:110px;border-radius:55px;background:#dff6ea;color:#1f9d63;font-size:70px;display:flex;align-items:center;justify-content:center}
.foot{font-size:28px;color:#6b7390}
"""
def page(tool, body, n):
    return f"<html><head><meta charset=utf-8><style>{CSS}</style></head><body><div class=top><span>0{n} / AI TOOLS FOR TEACHERS</span><span>{tool}</span></div><div class=c>{body}</div></body></html>"
def title(ic, name, sub, tag): return f"<div class=icon>{ic}</div><h1>{name}</h1><div class=sub>{sub}</div><div class=pill>{tag}</div>"
def cards(items): return "<div class=row>"+"".join(f"<div class=card>{a}<small>{b}</small></div>" for a,b in items)+"</div>"
S = []
N="NotebookLM"; P="Napkin AI"; C="Curipod"
S += [("n1",N,1,title("📓","NotebookLM","by Google","Your material. New possibilities.")),
("n2",N,1,"<h2>Start with your own material</h2>"+cards([("Your notes","TXT"),("PDFs","PDF"),("Textbooks","BOOK")])+"<div class=btn>Upload to NotebookLM</div>"),
("n3",N,1,"<h2>Turn your sources into…</h2>"+cards([("Presentations","Slides from your notes"),("Narrative videos","Explained out loud")])+"<div class=foot>Built from the material you upload</div>"),
("n4",N,1,"<div class=free>FREE</div><h2>Get started with<br><span class=blue>a Google account</span></h2>"),
("n5",N,1,"<h2>Grounded in your sources</h2><div class=row><div class=card>Textbooks</div><div class=arrow>→</div><div class=card>NotebookLM</div><div class=arrow>→</div><div class=chk>✓</div></div><div class=foot><b>Your material is the starting point.</b></div>"),
("p1",P,2,title("🧩","Napkin AI","Turn your words into visuals","Less designing. More explaining.")),
("p2",P,2,"<h2>Paste a paragraph</h2><div class=card style='width:760px;text-align:left;font-weight:600'>A great lesson starts with a clear idea. Organise your thoughts, simplify the message, and turn it into a visual children remember.</div><div class=btn>Generate visuals</div>"),
("p3",P,2,"<h2>One paragraph. Clear visuals.</h2>"+cards([("Diagram","Main idea → details"),("Flowchart","Plan → Create → Share"),("Infographic","Organise · Simplify")])),
("p4",P,2,"<div class=free>FREE PLAN</div><h2>Weekly credits</h2><div class=sub>for creating your visuals</div>"),
("p5",P,2,"<h2>Export visuals as images</h2><div class=row><div class=card>Your visual</div><div class=arrow>→</div><div class=card>Your presentation<small>Ready to add to your slides</small></div></div>"),
("c1",C,3,title("💬","Curipod","Make your lessons interactive","Give your students a voice.")),
("c2",C,3,"<h2>Slides that invite participation</h2><div class=card style='width:760px;text-align:left'>What should we explore next?<div class=bar style='width:80%;background:#2f5fe0'></div><div class=bar style='width:50%;background:#1f9d63'></div><div class=bar style='width:30%;background:#d9a32e'></div></div>"),
("c3",C,3,"<h2>Live polls. Word clouds.</h2>"+cards([("Collect opinions","Live poll"),("Bring ideas together","Word cloud: <b class=blue>Ideas</b> · <b class=green>Curiosity</b> · Teamwork")])),
("c4",C,3,"<h2>Turn your audience into participants</h2><div class=card style='width:760px'>Quick group activity<small>Discuss one idea with your team.</small></div><div class=btn>Join the activity</div>"),
("c5",C,3,"<h2>Made for shared learning</h2>"+cards([("Group presentations",""),("Discussions","")])+"<div class='blue' style='font-size:34px;font-weight:700'>Present. Participate. Connect.</div>"),
]
for k,t,n,b in S:
    open(f"slides/{k}.html","w").write(page(t,b,n))
print(len(S))
