<!DOCTYPE html>
<html><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>ZARA - JARVIS AI</title>
<style>
*{margin:0;padding:0;box-sizing:border-box;font-family:sans-serif}
body{background:#000;color:#fff;overflow:hidden}
#welcome{height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#001a33}
.reactor{width:130px;height:130px;border-radius:50%;border:4px solid #00d4ff;display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:bold}
h1{margin-top:15px;color:#00d4ff;text-align:center}
input{padding:12px;width:280px;border-radius:10px;border:1px solid #00d4ff;background:#111;color:#fff;margin:5px}
button{padding:12px;width:280px;border-radius:10px;background:#00d4ff;font-weight:bold;margin:5px}
#chatScreen{display:none;height:100vh;flex-direction:column}
#top{display:flex;justify-content:space-between;padding:10px;background:#001a33}
#msgs{flex:1;overflow-y:auto;padding:10px;display:flex;flex-direction:column;gap:8px}
.msg{max-width:85%;padding:10px;border-radius:12px}
.me{align-self:flex-end;background:#00d4ff;color:#000}
.zara{align-self:flex-start;background:#1a1a1a;border:1px solid #00d4ff}
#bottom{display:flex;gap:5px;padding:10px;background:#111}
#bottom input{flex:1}
#bottom button{width:55px}
img.gen{width:100%;border-radius:10px;margin-top:5px}
select{background:#111;color:#fff;padding:6px}
</style></head><body>
<div id="welcome">
<div class="reactor">ZARA</div>
<h1>HELLO, I AM ZARA</h1>
<p>JARVIS Mode - Prathmesh's AI</p>
<input id="email" placeholder="Email - prathmesh@gmail.com">
<input id="pass" type="password" placeholder="Password - zara123">
<input id="key" placeholder="Key - ZARA-100">
<button onclick="login()">LOGIN / ENTER ZARA</button>
<p id="loginMsg"></p>
</div>
<div id="chatScreen">
<div id="top"><b>ZARA - JARVIS</b><div>
<select id="voiceSel"><option>Female</option><option>Male</option></select>
<button style="width:auto" onclick="clearChat()">Delete</button>
<button style="width:auto" onclick="logout()">Logout</button>
</div></div>
<div id="msgs"></div>
<div id="bottom">
<button onclick="startMic()">🎤</button>
<input id="txt" placeholder="Bol Prathmesh...">
<button onclick="send()">➤</button>
<button onclick="speakLast()">🔊</button>
</div></div>
<!DOCTYPE html>
<html><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>ZARA - JARVIS AI</title>
<style>
*{margin:0;padding:0;box-sizing:border-box;font-family:sans-serif}
body{background:#000;color:#fff;overflow:hidden}
#welcome{height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#001a33}
.reactor{width:130px;height:130px;border-radius:50%;border:4px solid #00d4ff;display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:bold}
h1{margin-top:15px;color:#00d4ff;text-align:center}
input{padding:12px;width:280px;border-radius:10px;border:1px solid #00d4ff;background:#111;color:#fff;margin:5px}
button{padding:12px;width:280px;border-radius:10px;background:#00d4ff;font-weight:bold;margin:5px}
#chatScreen{display:none;height:100vh;flex-direction:column}
#top{display:flex;justify-content:space-between;padding:10px;background:#001a33}
#msgs{flex:1;overflow-y:auto;padding:10px;display:flex;flex-direction:column;gap:8px}
.msg{max-width:85%;padding:10px;border-radius:12px}
.me{align-self:flex-end;background:#00d4ff;color:#000}
.zara{align-self:flex-start;background:#1a1a1a;border:1px solid #00d4ff}
#bottom{display:flex;gap:5px;padding:10px;background:#111}
#bottom input{flex:1}
#bottom button{width:55px}
img.gen{width:100%;border-radius:10px;margin-top:5px}
select{background:#111;color:#fff;padding:6px}
</style></head><body>
<div id="welcome">
<div class="reactor">ZARA</div>
<h1>HELLO, I AM ZARA</h1>
<p>JARVIS Mode - Prathmesh's AI</p>
<input id="email" placeholder="Email - prathmesh@gmail.com">
<input id="pass" type="password" placeholder="Password - zara123">
<input id="key" placeholder="Key - ZARA-100">
<button onclick="login()">LOGIN / ENTER ZARA</button>
<p id="loginMsg"></p>
</div>
<div id="chatScreen">
<div id="top"><b>ZARA - JARVIS</b><div>
<select id="voiceSel"><option>Female</option><option>Male</option></select>
<button style="width:auto" onclick="clearChat()">Delete</button>
<button style="width:auto" onclick="logout()">Logout</button>
</div></div>
<div id="msgs"></div>
<div id="bottom">
<button onclick="startMic()">🎤</button>
<input id="txt" placeholder="Bol Prathmesh...">
<button onclick="send()">➤</button>
<button onclick="speakLast()">🔊</button>
</div></div>
<script>