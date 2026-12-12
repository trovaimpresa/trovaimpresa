/* =====================================================================
   12 dicembre 2026 — TOCCO SULL'AVVISO DENTRO LE APP iPhone
   Quando si tocca un avviso (Apple APNs), l'app apre la pagina scritta
   nel messaggio (data.url): gestionale, pannelli, admin, Giornate.
   Prima l'ascolto stava solo in gestionale-app.html: nei pannelli il
   tocco apriva l'app e basta.
   Va caricato in ogni pagina dove un avviso puo' portare. Se l'app parte
   da spenta, Capacitor tiene da parte il tocco finche' una pagina con
   questo file non si mette in ascolto.
   12 dic 2026: anche Android (Firebase), solo nelle build con «TIAvvisi/».
   ===================================================================== */
(function () {
  if (window.__toccoAvviso) return;
  window.__toccoAvviso = true;
  var C = window.Capacitor;
  try {
    if (!(C && C.isNativePlatform && C.isNativePlatform() && C.getPlatform)) return;
    var so = C.getPlatform();
    if (!(so === 'ios' || (so === 'android' && /TIAvvisi\//.test(navigator.userAgent || '')))) return;
    var P = C.Plugins && C.Plugins.PushNotifications;
    if (!P) return;
    P.addListener('pushNotificationActionPerformed', function (a) {
      var u = a && a.notification && a.notification.data && a.notification.data.url;
      if (!u || !/^\/[^\/]/.test(u)) return;
      var qui = location.pathname + location.search + location.hash;
      if (u === qui) return;
      location.href = u;
    });
  } catch (e) {}
})();
