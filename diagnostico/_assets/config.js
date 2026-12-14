// Configuración de los diagnósticos por empresa.
window.CONFIG_DIAG = {
  // Web App de Google Apps Script (termina en /exec) — guarda las respuestas en la Sheet
  // "Diagnósticos SoyLeo AI", una pestaña por empresa y etapa. Código en docs/apps-script-diagnosticos.gs
  ENDPOINT: "https://script.google.com/macros/s/AKfycbyrhiKr8xu1OgCJDeMk7ONdBy-F1nGtbB1rwPg-g7KBl8cA-jYJJxlIbdkOEzyp9gM/exec",

  // Link general, el mismo para todas las empresas: /diagnostico (inicial) y /diagnostico/final.
  // Son los códigos de las filas "empresas" de la pestaña "Empresas". No son secretos: el formulario
  // es abierto y pregunta en qué empresa trabaja cada persona.
  GENERAL: {
    inicial: "au71sk8oi3lwfh0w",
    final: "vvncuz71kdz66uf5"
  }
};
