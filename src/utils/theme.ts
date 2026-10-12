import { EmbedBuilder, ColorResolvable } from "discord.js";

// Paleta de Cores Oficial do Score RP
export const SCORE_COLORS: Record<
  "PRIMARY" | "SECONDARY" | "SUCCESS" | "DANGER" | "WARNING" | "VIP" | "DARK",
  ColorResolvable
> = {
  PRIMARY: "#2563EB",   // Azul Real Institucional
  SECONDARY: "#4F46E5", // Roxo / Indigo
  SUCCESS: "#10B981",   // Verde Esmeralda (Aprovações, Sucesso, Entrada em Serviço)
  DANGER: "#EF4444",    // Vermelho (Recusas, Punições, Fecho, Saída de Serviço)
  WARNING: "#F59E0B",   // Âmbar / Laranja (Avisos, Em Análise)
  VIP: "#EAB308",       // Dourado (Doações / Loja VIP)
  DARK: "#1E293B",      // Cinzento Escuro Slate para fundos neutros
};

// Emojis Padronizados da Interface
export const SCORE_EMOJIS = {
  CROWN: "👑",
  SHIELD: "🛡️",
  TICKET: "🎫",
  DUTY: "⏱️",
  VERIFY: "✅",
  CROSS: "❌",
  WARN: "⚠️",
  LOGS: "📜",
  SETTINGS: "⚙️",
  FIVEM: "🎮",
  DEV: "🛠️",
  SUGGEST: "💡",
  STAR: "⭐",
  PEOPLE: "👥",
  LOCK: "🔒",
  CHAT: "💬",
  RADIO: "📻",
};

/**
 * Cria uma Embed pré-formatada com o padrão visual blindado do Score RP
 */
export function createScoreEmbed(
  title: string,
  description?: string,
  color: ColorResolvable = SCORE_COLORS.PRIMARY
): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setTitle(title)
    .setColor(color)
    .setFooter({
      text: "Score RP • Sistema Oficial de Gestão",
    })
    .setTimestamp();

  if (description) {
    embed.setDescription(description);
  }

  return embed;
}