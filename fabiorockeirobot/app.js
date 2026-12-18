// FabioRockeiroBOT — página de licença.
// Enquanto o backend (Supabase + Mercado Pago) não está configurado, a página
// funciona em "modo vitrine": mostra tudo, mas o cadastro/pagamento avisa que
// está em ativação. Basta preencher CONFIG abaixo para ligar o fluxo real, sem
// mexer no resto da página.
const CONFIG = {
  // Projeto Supabase dedicado ao bot (criar um novo, separado do RockeiroBoard):
  SUPABASE_URL: "",        // ex.: https://xxxx.supabase.co
  SUPABASE_ANON_KEY: "",   // chave "anon public" do projeto
  // Edge Function que cria o pagamento Pix no Mercado Pago e devolve o link:
  CHECKOUT_FN: "checkout"  // nome da function (POST { plan }) -> { init_point }
};

const $ = (s) => document.querySelector(s);
const msg = (t, color) => { const m = $("#msg"); m.textContent = t; m.style.color = color || "var(--muted)"; };
$("#yr").textContent = new Date().getFullYear();

// ---------- carrossel de módulos ----------
const SHOTS = [
  ["alvo", "Alvo", "Escolha quem atacar, prioridade e distância."],
  ["ataques2", "Ataques", "Presets PvE/PvP/Boss, Anti-PK e postura."],
  ["cura", "Cura", "Magias e poções por vida/mana, com nomes em tibiano."],
  ["condicoes", "Condições", "Haste, buffs e curas de estado, sugeridos pela vocação."],
  ["equipamentos", "Equipamentos", "Equipar e repor anel, amuleto e munição."],
  ["pvp", "PvP", "Alarme de jogador, modos de caveira e lista de amigos/inimigos."],
  ["cavebot", "Cavebot", "Gravação de rota, escadas, teleports e lure."],
  ["party", "Party", "Aceita e convida party automaticamente."],
  ["ferramentas", "Ferramentas", "Timers de magia/item e ID do item no Look."],
  ["alarmes", "Alarmes", "Avisos de jogador, vida baixa, PM e queda."],
  ["perfis", "Perfis e atalhos", "Configuração pelo nick e teclas de atalho."]
];
(function carousel() {
  const track = document.getElementById("shotTrack");
  if (!track) return;
  const dots = document.getElementById("shotDots"), thumbs = document.getElementById("shotThumbs");
  const N = SHOTS.length, OFF = 60; // deslocamento lateral (% da largura do slide)
  let i = 0, timer = null;
  const slideEls = [];
  SHOTS.forEach((s, n) => {
    const slide = document.createElement("div");
    slide.className = "shot-slide";
    slide.innerHTML = '<img src="shots/' + s[0] + '.png" alt="' + s[1] + '" loading="' + (n ? "lazy" : "eager") + '"><div class="shot-cap"><b>' + s[1] + '</b><span>' + s[2] + '</span></div>';
    slide.addEventListener("click", () => { const d = rel(n); if (d) go(i + d, true); });
    track.appendChild(slide); slideEls.push(slide);
    const d = document.createElement("button"); d.setAttribute("aria-label", s[1]); d.addEventListener("click", () => go(n, true)); dots.appendChild(d);
    const t = document.createElement("button"); t.textContent = s[1]; t.addEventListener("click", () => go(n, true)); thumbs.appendChild(t);
  });
  const dEls = [...dots.children], tEls = [...thumbs.children];
  // distância circular de n até o slide atual (-.. 0 .. +)
  function rel(n) { let d = n - i; if (d > N / 2) d -= N; if (d < -N / 2) d += N; return d; }
  function place() {
    slideEls.forEach((el, n) => {
      const d = rel(n);
      el.classList.toggle("is-center", d === 0);
      let t, op, z, pe;
      if (d === 0) { t = "translate(-50%,-50%) scale(1)"; op = 1; z = 5; pe = "auto"; }
      else if (d === -1) { t = "translate(calc(-50% - " + OFF + "%),-50%) scale(.8)"; op = .4; z = 3; pe = "auto"; }
      else if (d === 1) { t = "translate(calc(-50% + " + OFF + "%),-50%) scale(.8)"; op = .4; z = 3; pe = "auto"; }
      else { const dir = d < 0 ? -1 : 1; t = "translate(calc(-50% + " + (dir * 95) + "%),-50%) scale(.68)"; op = 0; z = 1; pe = "none"; }
      el.style.transform = t; el.style.opacity = op; el.style.zIndex = z; el.style.pointerEvents = pe;
    });
    dEls.forEach((e, k) => e.classList.toggle("on", k === i));
    tEls.forEach((e, k) => e.classList.toggle("on", k === i));
  }
  function go(n, stop) { i = (n % N + N) % N; place(); if (stop) rearm(); }
  function rearm() { clearInterval(timer); timer = setInterval(() => go(i + 1), 4500); }
  document.getElementById("shotNext").addEventListener("click", () => go(i + 1, true));
  document.getElementById("shotPrev").addEventListener("click", () => go(i - 1, true));
  place(); rearm();
})();

const ready = Boolean(CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY);
let sb = null, mode = "login", pendingPlan = null;

// abre o painel de login/cadastro
function openAuth(which) {
  mode = which;
  $("#authPanel").classList.add("on");
  $("#doAuth").textContent = which === "register" ? "Criar conta" : "Entrar";
  $("#pass").setAttribute("autocomplete", which === "register" ? "new-password" : "current-password");
  if (!ready) { $("#soonFlag").hidden = false; }
  $("#email").focus();
}
$("#goRegister").addEventListener("click", () => openAuth("register"));
$("#goLogin").addEventListener("click", () => openAuth("login"));

// escolher plano -> precisa estar logado; leva ao fluxo de pagamento
document.querySelectorAll("[data-plan]").forEach((b) => {
  b.addEventListener("click", () => {
    pendingPlan = b.getAttribute("data-plan");
    document.getElementById("conta").scrollIntoView({ behavior: "smooth" });
    if (!ready) { openAuth("register"); return; }
    if (sb) startCheckout(pendingPlan);
    else openAuth("register");
  });
});

async function boot() {
  if (!ready) {
    // modo vitrine: nada de formulário falso pegando senha
    $("#soonFlag").hidden = true; // só aparece ao tentar
    return;
  }
  // carrega o supabase-js sob demanda
  const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
  sb = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
  const { data } = await sb.auth.getSession();
  if (data && data.session) onLogged(data.session.user);
}

$("#doAuth").addEventListener("click", async () => {
  const email = $("#email").value.trim(), pass = $("#pass").value;
  if (!email || !pass) { msg("Preencha e-mail e senha.", "var(--red)"); return; }
  if (!ready || !sb) { msg("Cadastro em ativação — volte em breve. 😉", "var(--gold)"); return; }
  msg("Aguarde…");
  try {
    if (mode === "register") {
      const { error } = await sb.auth.signUp({ email, password: pass });
      if (error) throw error;
      msg("Conta criada! Verifique seu e-mail se for pedido e faça login.", "var(--green)");
    } else {
      const { data, error } = await sb.auth.signInWithPassword({ email, password: pass });
      if (error) throw error;
      onLogged(data.user);
    }
  } catch (e) { msg(e.message || "Não consegui concluir.", "var(--red)"); }
});

function onLogged(user) {
  msg("Conectado como " + (user.email || "você") + ".", "var(--green)");
  if (pendingPlan) startCheckout(pendingPlan);
}

async function startCheckout(plan) {
  if (!sb) return;
  msg("Gerando o Pix do plano de " + plan + " dias…");
  try {
    const { data, error } = await sb.functions.invoke(CONFIG.CHECKOUT_FN, { body: { plan } });
    if (error) throw error;
    if (data && data.init_point) { window.location.href = data.init_point; return; }
    msg("Não recebi o link de pagamento. Tente de novo.", "var(--red)");
  } catch (e) { msg(e.message || "Falha ao iniciar o pagamento.", "var(--red)"); }
}

boot();
