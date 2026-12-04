/* ================= PRIVACY ================= */
/* desktop app downloads (GitHub release assets, always the newest version) */
const DLBASE="https://github.com/oenningxp/bdo-crafting-table/releases/latest/download/";
function renderDownload(){const lin=/Linux/.test(navigator.userAgent)&&!/Android/.test(navigator.userAgent);
  $("#view").innerHTML=`<div class="dlpage"><h2>Download the desktop app</h2><p class="note">The whole site packed into an app: works offline, opens instantly, keeps your login, and has an always-on-top overlay (Alt+Q) to look up recipes while you play. It updates itself.</p>
  <div class="dlopts"><a class="dlopt${lin?"":" pri"}" href="${DLBASE}BDO-Crafting-Table-Setup.exe"><b>⊞ Download for Windows</b><small>Windows 10 / 11 · installer (.exe)</small></a>
  <a class="dlopt${lin?" pri":""}" href="${DLBASE}BDO-Crafting-Table.AppImage"><b>🐧 Download for Linux</b><small>AppImage · most distros (x64)</small></a></div>
  <details class="note"><summary>How to run the Linux AppImage</summary>Make it executable, then double-click it — or in a terminal: <code>chmod +x BDO-Crafting-Table.AppImage && ./BDO-Crafting-Table.AppImage</code>. If it doesn't start, install <code>libfuse2</code> (Ubuntu/Debian: <code>sudo apt install libfuse2</code>). The global shortcut may not work on Wayland in every desktop.</details></div>`}
function renderPrivacy(){$("#view").innerHTML=`%%PRIVACY%%`}
$("#delGo").addEventListener("click",async()=>{const m=$("#delMsg");if(!confirm("Delete your account for good? This can't be undone."))return;
  try{await api("account/delete",{password:$("#delPass").value,code:$("#delCode").value});setUser(null);$("#authDlg").classList.remove("open");$("#delPass").value=$("#delCode").value="";alert("Your account was deleted.")}catch(e){m.textContent=e.message}});
