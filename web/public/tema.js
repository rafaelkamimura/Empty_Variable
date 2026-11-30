// Aplica o tema escolhido (docs/frontend/diretrizes.md §2.6) antes do Angular subir, para a tela
// não piscar. Mesma chave e mesmos valores de web/src/app/core/tema.ts; o escuro é o padrão.
try {
  var tema = localStorage.getItem("ev-tema");
  if (tema === "claro" || tema === "automatico") document.documentElement.dataset.tema = tema;
} catch (e) {
  // Sem armazenamento: fica o escuro.
}
