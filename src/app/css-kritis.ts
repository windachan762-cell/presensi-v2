/**
 * CSS KRITIS SEBARIS — perbaikan FOUC muat dingin (2026-12-10).
 *
 * globals.css terbangun ~94 KB; pada muat pertama (cache kosong,
 * jaringan lambat) peramban sempat melukis halaman POLOS sebelum
 * berkas CSS utama tiba. Blok ini adalah salinan PERSIS (nilai sama,
 * diminifikasi) dari aturan yang dipakai permukaan pertama —
 * dasar dokumen, cangkang login & verifikasi, layar muat bermerek
 * (ls-*), dan bilah progres navigasi (np-*) — disisipkan sebagai
 * <style> sebaris di awal <body> oleh layout akar, jadi cat pertama
 * sudah bergaya penuh. Sesudah CSS utama tiba, aturan yang sama
 * menimpanya tanpa perubahan tampilan (nilai identik). Sumber
 * kebenaran tetap berkas CSS aslinya; blok ini WAJIB diselaraskan
 * bila aturan-aturan itu berubah.
 *
 * Ukuran: ~8,6 KB mentah (target < 15 KB).
 */
export const CSS_KRITIS = `
*{box-sizing:border-box;margin:0;padding:0}
html,body{max-width:100%;overflow-x:hidden}
body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;color:#14171a;background:radial-gradient(120% 55% at 88% 0%,rgba(206,238,226,.85) 0%,rgba(206,238,226,0) 55%),radial-gradient(75% 45% at 0% 100%,rgba(247,240,224,.8) 0%,rgba(247,240,224,0) 55%),linear-gradient(180deg,#f4f8f6 0%,#f7f8f6 100%);min-height:100vh;min-height:100dvh;-webkit-font-smoothing:antialiased}
button,input{font-family:inherit}
.login-wrap{width:100%;max-width:560px;margin:0 auto;padding:clamp(28px,8dvh,140px) clamp(20px,4.3vw,28px) 48px;display:flex;flex-direction:column;align-items:center}
.logo-box{width:clamp(68px,16vw,168px);height:clamp(68px,16vw,168px);border-radius:clamp(14px,3.4vw,22px);background:linear-gradient(150deg,#0d7354 0%,#0a5f45 100%);display:flex;align-items:center;justify-content:center;box-shadow:0 20px 34px rgba(10,95,69,.28)}
.logo-box svg{width:56%;height:56%}
.login-title{margin-top:clamp(16px,4.6vw,30px);font-size:clamp(26px,7.2vw,34px);font-weight:800;letter-spacing:-.5px;color:#101215;text-align:center}
.login-subtitle{margin-top:clamp(6px,1.8vw,10px);font-size:clamp(15px,4.1vw,19px);color:#454e57;text-align:center}
.login-card{margin-top:clamp(24px,6.5vw,46px);width:100%;background:#fff;border:1px solid #edf1ee;border-radius:16px;box-shadow:0 3px 14px rgba(20,30,25,.05);padding:clamp(22px,5.6vw,38px) clamp(18px,5vw,34px) clamp(26px,6.2vw,42px)}
.field-label{display:block;font-size:clamp(15px,4.1vw,19px);font-weight:700;color:#14171a;margin-bottom:clamp(8px,2.2vw,12px)}
.field{display:flex;align-items:center;gap:clamp(10px,3vw,14px);height:clamp(50px,13vw,62px);border:1.5px solid #c7d1ca;border-radius:12px;padding:0 clamp(12px,3.6vw,18px);background:#fff}
.field:focus-within{border-color:#0a5f45}
.field svg{flex:0 0 auto;width:clamp(21px,5.6vw,27px);height:clamp(21px,5.6vw,27px);color:#2b2f33}
.field input{flex:1 1 auto;min-width:0;border:none;outline:none;background:transparent;font-size:clamp(16px,4.6vw,18px);color:#14171a;height:100%}
.field input::placeholder{color:#6b7280}
.field-group-spaced{margin-top:clamp(18px,5.2vw,28px)}
.eye-btn{flex:0 0 auto;display:flex;align-items:center;justify-content:center;width:48px;height:48px;margin-right:-12px;background:none;border:none;cursor:pointer;color:#2b2f33}
.forgot-row{margin-top:clamp(14px,4vw,20px);text-align:right}
.forgot-link{color:#0a6a4b;font-size:clamp(14px,3.9vw,17px);font-weight:600;text-decoration:none;display:inline-flex;align-items:center;min-height:48px}
.login-note{margin-top:clamp(16px,4.4vw,24px);width:100%;padding:clamp(10px,3vw,13px) clamp(14px,4vw,18px);background:#fdf6e0;border:1px solid #ecd9a0;border-radius:12px;color:#7a5b12;font-size:clamp(13.5px,3.9vw,15.5px);font-weight:600;line-height:1.5;text-align:center}
.ingat-row{margin-top:clamp(6px,1.8vw,10px)}
.ingat-label{display:flex;align-items:center;gap:12px;min-height:48px;padding:6px 2px;cursor:pointer;-webkit-tap-highlight-color:transparent}
.ingat-input{position:absolute;opacity:0;width:1px;height:1px;overflow:hidden}
.ingat-box{flex:0 0 auto;width:26px;height:26px;border:2px solid #b9c6bd;border-radius:8px;background:#fff;display:grid;place-items:center;transition:background-color .15s ease,border-color .15s ease}
.ingat-box-aktif{background:#0a5f45;border-color:#0a5f45}
.ingat-label:focus-within .ingat-box{outline:2px solid #0a5f45;outline-offset:2px}
.ingat-teks{font-size:clamp(14px,3.9vw,16.5px);font-weight:600;color:#2b2f33;line-height:1.4}
.form-error{margin-top:clamp(14px,4vw,20px);padding:clamp(10px,3vw,12px) clamp(12px,3.4vw,14px);background:#fdecea;border:1px solid #f3c1bc;border-radius:10px;color:#b3261e;font-size:clamp(13.5px,3.9vw,15px);font-weight:600;line-height:1.45}
.otp-card .form-error{margin-top:clamp(12px,3.6vw,16px)}
.submit-btn{margin-top:clamp(22px,6.2vw,32px);width:100%;height:clamp(52px,13.5vw,64px);border:none;border-radius:12px;background:linear-gradient(150deg,#0d7354 0%,#0a5f45 100%);color:#fff;font-size:clamp(16px,4.7vw,20px);font-weight:700;display:flex;align-items:center;justify-content:center;gap:clamp(10px,3vw,14px);cursor:pointer;box-shadow:0 12px 22px rgba(10,95,69,.22)}
.submit-btn svg{width:clamp(20px,5.4vw,25px);height:clamp(20px,5.4vw,25px)}
.login-footer{margin-top:clamp(24px,6.5vw,38px);text-align:center}
.login-footer .line1{font-size:clamp(14px,3.9vw,17px);color:#31373d}
.login-footer .line2{margin-top:clamp(6px,1.8vw,9px);font-size:clamp(13px,3.7vw,16px);color:#5b656d}
.login-footer .line2 a{color:inherit;text-decoration:none;display:inline-block;padding:6px 10px;margin:-6px -10px;border-radius:8px;-webkit-tap-highlight-color:transparent}
.login-footer .line2 a:hover{color:#0a5f45;text-decoration:underline;text-underline-offset:3px}
.login-footer .line2 a:focus-visible{outline:2px solid #0a5f45;outline-offset:2px}
.otp-page{min-height:100vh;min-height:100dvh;display:flex;flex-direction:column}
.otp-wrap{width:100%;max-width:480px;margin:0 auto;padding:clamp(10px,3vw,14px) clamp(10px,3vw,14px) 0}
.otp-card{background:#fff;border:1px solid #edf1ee;border-radius:12px;box-shadow:0 3px 14px rgba(20,30,25,.05);padding:clamp(20px,5.6vw,28px) clamp(16px,5.2vw,26px) clamp(22px,6vw,30px)}
.otp-title{font-size:clamp(18px,5.2vw,21px);font-weight:800;color:#14171a}
.otp-desc{margin-top:clamp(8px,2.4vw,10px);font-size:clamp(13.5px,3.9vw,15px);line-height:1.55;color:#3d454e}
.otp-row{margin-top:clamp(18px,5.2vw,24px);display:flex;gap:clamp(6px,2vw,10px)}
.otp-box{flex:1 1 0;min-width:0;height:clamp(48px,13.5vw,54px);min-height:48px;border:1.5px solid #d8dee2;border-radius:8px;background:#fff;text-align:center;font-size:clamp(18px,5.5vw,21px);font-weight:700;color:#14171a;outline:none}
.otp-box:focus{border-color:#0a5f45;border-width:2px}
.otp-help-row{margin-top:clamp(16px,5vw,22px);display:flex;align-items:center;justify-content:space-between;gap:clamp(8px,2.5vw,16px);font-size:clamp(13px,3.7vw,14.5px)}
.otp-help-text{color:#3d454e}
.resend-link{background:none;border:none;padding:0;min-height:48px;display:inline-flex;align-items:center;color:#0a6a4b;font-size:clamp(13px,3.7vw,14.5px);font-weight:600;cursor:pointer;white-space:nowrap}
.verify-btn{margin-top:clamp(10px,3vw,14px);width:100%;height:clamp(48px,13vw,54px);border:none;border-radius:8px;background:linear-gradient(150deg,#0d7354 0%,#0a5f45 100%);color:#fff;font-size:clamp(15px,4.3vw,16.5px);font-weight:700;cursor:pointer}
.pemulihan-field{margin-top:clamp(18px,5.2vw,24px)}
.pemulihan-input{margin-top:8px;width:100%;height:clamp(48px,13.5vw,54px);min-height:48px;border:1.5px solid #d8dee2;border-radius:8px;background:#fff;text-align:center;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:clamp(17px,5vw,20px);font-weight:700;letter-spacing:1px;color:#14171a;outline:none}
.pemulihan-input:focus{border-color:#0a5f45;border-width:2px}
.pemulihan-petunjuk{margin-top:clamp(10px,3vw,14px);line-height:1.55;font-size:clamp(13px,3.7vw,14.5px)}
.pemulihan-info{margin-top:clamp(18px,5.2vw,24px);background:#fdf3e3;border:1px solid #f3ddba;border-radius:10px;padding:clamp(12px,3.6vw,16px);color:#7c4d0d;font-size:clamp(13.5px,3.9vw,15px);font-weight:600;line-height:1.55}
.otp-mode-row{margin-top:clamp(4px,1.5vw,8px);display:flex;justify-content:center}
.back-link{margin:10px auto 0;display:flex;align-items:center;justify-content:center;gap:8px;min-height:48px;background:none;border:none;color:#1d2126;font-size:clamp(14px,3.9vw,15px);font-weight:600;cursor:pointer}
.otp-footer{margin-top:auto;padding:clamp(18px,5vw,22px) 12px calc(clamp(20px,6vw,26px) + env(safe-area-inset-bottom,0px));display:flex;align-items:center;justify-content:center;gap:8px;color:#59636c;font-size:clamp(12.5px,3.5vw,13.5px);text-align:center}
.otp-footer svg{flex:0 0 auto;color:#0a6a4b}
.ls-layar{min-height:100vh;min-height:100dvh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:24px}
.ls-logo-wadah{position:relative;width:clamp(60px,12vw,140px);height:clamp(60px,12vw,140px);flex:none;animation:ls-denyut 1400ms ease-in-out infinite}
.ls-logo-tahan{position:absolute;inset:0;border-radius:50%;border:2px solid rgba(10,95,69,.22);box-sizing:border-box}
.ls-logo-img{position:absolute;inset:0;width:100%;height:100%;border-radius:50%;object-fit:contain;display:block;transition:opacity 150ms ease-out}
@keyframes ls-denyut{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.07);opacity:.88}}
.ls-putar{width:26px;height:26px;border-radius:50%;border:3px solid rgba(10,95,69,.2);border-top-color:#0a5f45;box-sizing:border-box;animation:ls-putar 750ms linear infinite}
@keyframes ls-putar{to{transform:rotate(360deg)}}
.ls-teks{font-size:15px;font-weight:700;color:#0a5f45;letter-spacing:.2px}
.np-bilah{position:fixed;top:0;left:0;right:0;height:3px;z-index:999;pointer-events:none;opacity:0;transition:opacity 200ms ease-out}
.np-bilah.np-tampil{opacity:1}
.np-bilah-isi{height:100%;width:100%;background:linear-gradient(90deg,#0d7354 0%,#0a5f45 60%,#12805f 100%);box-shadow:0 1px 6px rgba(10,95,69,.45);transform-origin:left center;transform:scaleX(0)}
.np-bilah.np-tampil .np-bilah-isi{animation:np-isi 2400ms cubic-bezier(.16,.84,.3,1) forwards}
@keyframes np-isi{0%{transform:scaleX(.3)}100%{transform:scaleX(.85)}}
.np-chip{position:fixed;top:calc(14px + env(safe-area-inset-top,0px));left:50%;z-index:999;display:flex;align-items:center;gap:9px;padding:9px 16px 9px 12px;background:#fff;border:1px solid #e3ece7;border-radius:999px;box-shadow:0 10px 28px rgba(16,42,32,.18);color:#0a5f45;font-size:14px;font-weight:700;letter-spacing:.1px;white-space:nowrap;pointer-events:none;opacity:0;visibility:hidden;transform:translate(-50%,-10px);transition:opacity 220ms ease-out,transform 220ms ease-out,visibility 0s linear 220ms}
.np-chip.np-tampil{opacity:1;visibility:visible;transform:translate(-50%,0);transition:opacity 220ms ease-out,transform 220ms ease-out,visibility 0s}
.np-putar{flex:0 0 auto;width:17px;height:17px;border-radius:50%;border:2.5px solid rgba(10,95,69,.22);border-top-color:#0a5f45;animation:np-putar 700ms linear infinite}
@keyframes np-putar{to{transform:rotate(360deg)}}
@media (max-width:380px){.login-wrap{padding-left:16px;padding-right:16px}.login-title{font-size:25px;letter-spacing:-.3px}.login-card{padding:20px 16px 24px}.field{padding:0 10px}.eye-btn{margin-right:-8px}.otp-wrap{padding:8px 8px 0}}
#gerbang-muat{animation:gm-sembunyi .3s ease-out 4s forwards}
@keyframes gm-sembunyi{to{opacity:0;visibility:hidden}}
@media (prefers-reduced-motion:reduce){.ls-logo-wadah,.ls-putar,.np-putar{animation:none}.ls-logo-img{transition:none}.np-bilah{transition:none}.np-bilah.np-tampil .np-bilah-isi{animation:none;transform:scaleX(.85)}.np-chip{transition:none;transform:translate(-50%,0)}}
`;
