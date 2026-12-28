(() => {
  const base = new URL("./", window.location.href);

  const isNativeApp = Boolean(window.Capacitor?.isNativePlatform?.());

  if (!isNativeApp && "serviceWorker" in navigator) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let refreshing = false;

    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (hadController && !refreshing) {
        refreshing = true;
        window.location.reload();
      }
    });

    window.addEventListener("load", async () => {
      try {
        const registration = await navigator.serviceWorker.register(
          new URL("sw.js", base),
          { scope: base.pathname, updateViaCache: "none" }
        );
        await registration.update();
      } catch (error) {
        console.warn("Kairvexia: não foi possível atualizar o aplicativo.", error);
      }
    });
  }

  if (isNativeApp) return;

  let installPrompt = null;
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "＋ Instalar app";
  button.setAttribute("aria-label", "Instalar Kairvexia Studio como aplicativo");
  Object.assign(button.style, {
    position: "fixed", right: "16px", bottom: "max(16px, env(safe-area-inset-bottom))",
    zIndex: "10000", border: "1px solid rgba(255,117,104,.5)", borderRadius: "14px",
    padding: "12px 16px", color: "#fff", font: "700 13px Inter,system-ui,sans-serif",
    background: "linear-gradient(110deg,#b94f4a,#9367ff)", boxShadow: "0 8px 28px rgba(0,0,0,.35)",
    cursor: "pointer", display: "none"
  });

  document.addEventListener("DOMContentLoaded", () => document.body.append(button));

  const standalone = () =>
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

  const showButton = () => {
    if (!standalone()) button.style.display = "block";
  };

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    installPrompt = event;
    showButton();
  });

  window.addEventListener("appinstalled", () => {
    installPrompt = null;
    button.style.display = "none";
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", showButton);
  } else {
    showButton();
  }

  button.addEventListener("click", async () => {
    const accepted = window.confirm(
      "Você está instalando a versão web leve do Kairvexia Studio.\n\n" +
      "Esta instalação não inclui os modelos de IA e não baixa vários GB em segundo plano. " +
      "A edição Android Completa, com os modelos integrados em um único fluxo, ainda está em desenvolvimento e não está disponível.\n\n" +
      "Deseja instalar a versão leve?"
    );
    if (!accepted) return;

    if (installPrompt) {
      installPrompt.prompt();
      await installPrompt.userChoice;
      installPrompt = null;
      if (standalone()) button.style.display = "none";
      return;
    }

    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    alert(isIOS
      ? 'Para instalar: toque em Compartilhar e depois em “Adicionar à Tela de Início”.'
      : 'No Chrome, abra o menu ⋮ e escolha “Instalar app” ou “Adicionar à tela inicial”. Se a opção ainda não aparecer, confira se o site terminou de atualizar e recarregue a página.');
  });
})();
