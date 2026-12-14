/* Password-protected exports. This protects the file, not browser storage. */
const BACKUP_ENC = 'backup-encrypted';
const BACKUP_CAP = 16 * 1024 * 1024;
const backupWebCrypto = () => globalThis.crypto?.subtle;
const backupEncode = text => new TextEncoder().encode(text);
const backupCipher = iv => ({name:'AES-GCM',iv,tagLength:128,additionalData:backupEncode('icu-ref|backup-encrypted|1')});
function backupToBase64(bytes) {
  let binary = '';
  for (let i=0;i<bytes.length;i+=8192) binary += String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(binary);
}
const backupFromBase64 = s => Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function decodeProtectedBackup(o) {
  const b64 = s => typeof s === 'string' && s.length%4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(s);
  if (o.app!=='icu-ref' || o.type!==BACKUP_ENC || o.format!==1 || Object.keys(o).length!==6 ||
    o.salt?.length!==24 || o.iv?.length!==16 || !b64(o.salt) || !b64(o.iv) ||
    typeof o.ciphertext!=='string' || o.ciphertext.length>BACKUP_CAP || !b64(o.ciphertext)) throw new Error('format');
  const salt=backupFromBase64(o.salt), iv=backupFromBase64(o.iv), data=backupFromBase64(o.ciphertext);
  if (salt.length!==16 || iv.length!==12 || data.length<17) throw new Error('format');
  return {salt,iv,data};
}
async function deriveBackupKey(password,salt,usage) {
  const subtle=backupWebCrypto();
  const base=await subtle.importKey('raw',backupEncode(password),'PBKDF2',false,['deriveKey']);
  return subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},base,
    {name:'AES-GCM',length:256},false,[usage]);
}
async function encryptBackup(text,password) {
  const bytes=backupEncode(text);
  if (bytes.length>Math.floor((BACKUP_CAP-256)*3/4)-16) throw new RangeError('size');
  const salt=crypto.getRandomValues(new Uint8Array(16)), iv=crypto.getRandomValues(new Uint8Array(12));
  const key=await deriveBackupKey(password,salt,'encrypt');
  const data=new Uint8Array(await backupWebCrypto().encrypt(backupCipher(iv),key,bytes));
  return JSON.stringify({app:'icu-ref',type:BACKUP_ENC,format:1,salt:backupToBase64(salt),
    iv:backupToBase64(iv),ciphertext:backupToBase64(data)});
}
async function decryptBackup(parts,password) {
  const key=await deriveBackupKey(password,parts.salt,'decrypt');
  const data=await backupWebCrypto().decrypt(backupCipher(parts.iv),key,parts.data);
  const text=new TextDecoder('utf-8',{fatal:true}).decode(data);
  const o=JSON.parse(text);
  if (o?.app!=='icu-ref' || o.type!=='backup' || !o.pts || typeof o.pts!=='object' || Array.isArray(o.pts)) throw new Error('format');
  return text;
}
const backupNoCrypto = () => toast('Защищённые копии недоступны. Откройте ICU в браузере по HTTPS.');
function backupPasswordDialog(importing,onPassword,error='') {
  let password;
  dlg(`<h3>${importing ? 'Открыть защищённую копию' : 'Защитить резервную копию'}</h3>
    <p>${importing ? 'Пароль не хранится в приложении.' : 'Используйте длинную уникальную фразу. Без пароля копию нельзя открыть. Шифруется только файл, не карты в браузере.'}</p>
    <label class="fld wide"><span class="fl">Пароль</span><span class="fi"><input id="backupPassword" type="password" maxlength="1024" autocomplete="${importing?'current-password':'new-password'}"></span></label>
    ${importing ? '' : '<label class="fld wide"><span class="fl">Повторите пароль</span><span class="fi"><input id="backupPasswordConfirm" type="password" maxlength="1024" autocomplete="new-password"></span></label>'}
    <p id="backupCryptoError" class="call bad" role="alert" ${error?'':'hidden'}>${esc(error)}</p>`,[
    {t:'Отмена',cls:'ghost'},
    {t:importing?'Открыть':'Подготовить файл',validate:()=>{
      const value=$('#backupPassword').value;
      const errorText=!value ? 'Введите пароль.' : !importing && value.length<12 ? 'Введите не менее 12 символов.' :
        !importing && value!==$('#backupPasswordConfirm').value ? 'Пароли не совпадают.' : '';
      if (errorText) {
        const node=$('#backupCryptoError'); node.textContent=errorText; node.hidden=false;
        return false;
      }
      password=value; return true;
    },f:()=>{const value=password; password=undefined; void onPassword(value);}}
  ]);
}
async function prepareProtectedBackup(password) {
  dlg('<h3 id="backupCryptoBusy">Шифрование файла…</h3>',[{t:'Отмена'}]);
  const marker=$('#backupCryptoBusy');
  try {
    const text=await encryptBackup(pack('backup',{pts:S.pts}),password);
    if ($('#backupCryptoBusy')!==marker || $('#dlg').hidden) return;
    dlg('<h3>Защищённая копия готова</h3><p>Сохраните файл: сам по себе он не останется в приложении.</p>',[
      {t:'Отмена',cls:'ghost'},
      {t:'Сохранить защищённый файл',f:async()=>{
        const saved=await saveFile(new Blob([text],{type:'application/json'}),`orit-kopiya-${today()}-protected.json`);
        if (!saved) return;
        S.set.lastBackup=Date.now(); save(); if (view==='sync' || view==='home') render(true);
      }}
    ]);
  } catch(e) {
    if ($('#backupCryptoBusy')!==marker || $('#dlg').hidden) return;
    backupPasswordDialog(false,prepareProtectedBackup,e instanceof RangeError ?
      'Копия слишком большая для этого формата.' : 'Не удалось зашифровать файл. Копия не создана.');
  }
}
A.backupEncrypted = () => {
  if (!backupWebCrypto()) return backupNoCrypto();
  backupPasswordDialog(false,prepareProtectedBackup);
};
function openProtectedBackup(envelope,textLength) {
  let parts;
  try {
    if (textLength>BACKUP_CAP) throw new Error('size');
    parts=decodeProtectedBackup(envelope);
  } catch { return toast('Защищённая копия повреждена, слишком большая или её формат не поддерживается.'); }
  if (!backupWebCrypto()) return backupNoCrypto();
  const ask = error => backupPasswordDialog(true,async password=>{
    dlg('<h3 id="backupCryptoBusy">Проверяю защищённый файл…</h3>',[{t:'Отмена'}]);
    const marker=$('#backupCryptoBusy');
    let text;
    try { text=await decryptBackup(parts,password); }
    catch {
      if ($('#backupCryptoBusy')===marker && !$('#dlg').hidden) ask('Неверный пароль или файл повреждён. Карты не изменены.');
      return;
    }
    if ($('#backupCryptoBusy')!==marker || $('#dlg').hidden) return;
    $('#dlg').hidden=true;
    importText(text);
  },error);
  ask('');
}
