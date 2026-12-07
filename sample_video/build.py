import subprocess, os
D=56.0
# end card
open('endcard.html','w').write("""<html><body style="margin:0;width:720px;height:1280px;background:#fff;background-image:linear-gradient(#e8ecf3 1px,transparent 1px),linear-gradient(90deg,#e8ecf3 1px,transparent 1px);background-size:40px 40px;font-family:Inter,Arial;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;text-align:center">
<div style="font-size:30px;color:#6b7390;font-weight:700;letter-spacing:3px">SAMPLE VIDEO</div>
<div style="font-size:66px;font-weight:800;color:#1c2540">Abhyasa<br>Vidyalayam</div>
<div style="font-size:28px;color:#2f5fe0;font-weight:700">Child-centred · Activity-based · Stress-free</div></body></html>""")
open('r2.js','w').write("""const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:720,height:1280}});await p.goto('file://'+process.cwd()+'/endcard.html');await p.screenshot({path:'endcard.png'});await b.close()})();""")
subprocess.run(['node','r2.js'],check=True)
# presenter crops
subprocess.run(['ffmpeg','-v','error','-y','-i','presenter.png','-vf','scale=-2:1920,crop=1080:1920:(iw-1080)/2:0,scale=720:1280','pfull.png'],check=True)
subprocess.run(['ffmpeg','-v','error','-y','-i','presenter.png','-vf','scale=-2:1102,crop=1080:1102:(iw-1080)/2:0,scale=720:735','pbox.png'],check=True)
# slide timeline
SL=[('n1',6.6,10.4),('n2',10.4,14.2),('n3',14.2,17.5),('n4',17.5,20.1),('n5',20.1,23.0),
('p1',23.0,25.7),('p2',25.7,28.0),('p3',28.0,31.3),('p4',31.3,34.0),('p5',34.0,36.6),
('c1',36.6,39.0),('c2',39.0,41.3),('c3',41.3,43.7),('c4',43.7,47.1),('c5',47.1,50.6)]
caps=[("Three free AI tools",0,1.9),("every teacher should try!",2.08,3.8),("Not basic.",4.0,5.04),("Professional.",5.2,6.1),
("Number one:",6.64,7.8),("NotebookLM,",7.84,9.0),("by Google.",9.12,9.9),("Upload your notes,",10.4,11.8),("PDFs and textbooks,",11.84,13.7),("and it can turn them into",13.72,15.1),("a presentation",15.2,16.0),("or a video.",16.16,17.3),
("It's free with",17.52,18.4),("a Google account,",18.4,19.6),("and it answers only",19.68,21.0),("from your own sources.",21.04,22.5),
("Number two:",23.04,24.1),("Napkin AI.",24.16,25.3),("Paste a paragraph,",25.76,27.0),("and it creates a clean",27.0,28.3),("diagram, flowchart",28.32,29.9),("or infographic.",29.92,31.0),
("It has free",31.44,32.2),("weekly credits,",32.24,33.4),("and you can export",33.44,34.9),("your visuals as images.",35.0,36.1),
("Number three:",36.64,37.7),("Curipod.",37.76,38.6),("It builds interactive slides,",39.12,41.1),("with live polls",41.12,42.3),("and word clouds,",42.32,43.6),("so children become",43.68,44.7),("participants",44.72,45.6),("instead of listeners.",45.6,46.9),
("It's great for",47.28,48.2),("group activities",48.16,49.2),("and discussions.",49.28,50.4),("Try these with",50.8,51.7),("your class this week!",51.68,52.9)]
def t(s): h=int(s//3600);m=int(s%3600//60);return f"{h}:{m:02d}:{s%60:05.2f}"
ass="""[Script Info]
ScriptType: v4.00+
PlayResX: 720
PlayResY: 1280
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: Bar,Inter,46,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,0,0,5,10,10,10,1
Style: Full,Inter,52,&H00FFFFFF,&H00FFFFFF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,4,0,5,10,10,10,1
Style: Head,Inter,40,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,0,0,5,10,10,10,1
Style: Big,Inter,260,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,6,0,5,10,10,10,1
Style: Free,Inter,84,&H008FCC2E,&H008FCC2E,&H00FFFFFF,&H00000000,-1,0,0,0,100,100,0,0,1,5,0,5,10,10,10,1
[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
"""
for tx,a,b in caps:
    full = a<6.5 or a>50.5
    if a<6.5: continue
    if full: ass+=f"Dialogue: 1,{t(a)},{t(b)},Full,,0,0,0,,{{\\pos(360,1080)}}{tx}\n"
    else: ass+=f"Dialogue: 1,{t(a)},{t(b)},Bar,,0,0,0,,{{\\pos(360,510)}}{tx}\n"
ass+=f"Dialogue: 2,{t(0.3)},{t(6.4)},Big,,0,0,0,,{{\\pos(360,520)}}3\n"
ass+=f"Dialogue: 2,{t(0.5)},{t(6.4)},Free,,0,0,0,,{{\\pos(360,760)}}FREE\\NAI TOOLS\n"
for name,n,a,b in [('NotebookLM',1,6.6,23.0),('Napkin AI',2,23.0,36.6),('Curipod',3,36.6,50.6)]:
    ass+=f"Dialogue: 2,{t(a)},{t(b)},Head,,0,0,0,,{{\\pos(360,35)}}#{n} {{\\c&H8FCC2E&}}{name}\n"
open('cap.ass','w').write(ass)
cmd=['ffmpeg','-v','error','-y',
 '-f','lavfi','-i',f'color=c=black:s=720x1280:r=25:d={D}',
 '-loop','1','-framerate','25','-t','52.9','-i','pfull.png',
 '-loop','1','-framerate','25','-t','52.9','-i','pbox.png',
 '-loop','1','-framerate','25','-t','3.1','-i','endcard.png','-i','voice.mp3']
for k,a,b in SL: cmd+=['-loop','1','-framerate','25','-t',str(b-a),'-i',f'slides/{k}.png']
fc=["[1]zoompan=z='1+0.00025*on':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s=720x1280:fps=25[pf]",
    "[2]zoompan=z='1+0.0002*on':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s=720x735:fps=25[pb]",
    "[3]setpts=PTS+52.9/TB[ec]"]
cur='0'; 
fc.append("[0][pf]overlay=0:0:enable='lt(t,6.5)+gt(t,50.6)':eof_action=pass[v1]")
fc.append("[v1][pb]overlay=0:545:enable='between(t,6.5,50.6)':eof_action=pass[v2]")
last='v2'
for i,(k,a,b) in enumerate(SL):
    idx=5+i
    fc.append(f"[{idx}]scale=720:405,format=rgba,fade=in:st=0:d=0.25:alpha=1,setpts=PTS+{a}/TB[s{i}]")
    fc.append(f"[{last}][s{i}]overlay=0:70:eof_action=pass[o{i}]"); last=f'o{i}'
fc.append(f"[{last}][ec]overlay=0:0:eof_action=pass[v3]")
fc.append("[v3]ass=cap.ass:fontsdir=/usr/share/fonts/opentype/inter[v]")
fc.append(f"[4]apad=whole_dur={D}[a]")
cmd+=['-filter_complex',';'.join(fc),'-map','[v]','-map','[a]','-t',str(D),'-c:v','libx264','-pix_fmt','yuv420p','-crf','20','-preset','fast','-c:a','aac','-b:a','160k','sample_ai_tools_for_teachers.mp4']
subprocess.run(cmd,check=True)
