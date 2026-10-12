import {
  ChatInputCommandInteraction,
  SlashCommandBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  GuildMember,
  Guild,
} from "discord.js";
import { PermissionService } from "../utils/permissions";
import { ConfigService } from "../database/configService";
import { createScoreEmbed, SCORE_COLORS, SCORE_EMOJIS } from "../utils/theme";

export const data = new SlashCommandBuilder()
  .setName("painel")
  .setDescription("Abre o Painel Central de Configuração da Fundação e Direção");

export async function buildMainPanel(guildId: string, guild?: Guild) {
  const config = (await ConfigService.getConfig(guildId, guild)) as any;

  const statusBadge = (enabled: boolean) =>
    enabled ? "🟢 `ATIVO`" : "🔴 `INATIVO`";

  const getRoleDisplay = (roleId?: string | null) =>
    roleId ? `<@&${roleId}>` : "`Não Definido`";

  const presenceStatusLabel =
    config.presenceStatus === "idle"
      ? "🟡 Ausente (Idle)"
      : config.presenceStatus === "dnd"
      ? "🔴 Não Incomodar (DND)"
      : "🟢 Online";

  const embed = createScoreEmbed(
    `🏙️ SCORE ROLEPLAY • PAINEL EXECUTIVO`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
      `**Bem-vindo ao Centro de Controlo Oficial**\n` +
      `Gestão completa e dinâmica do servidor. Todas as alterações são salvas em tempo real no banco de dados.\n\n` +
      `👑 **Comando da Cidade:**\n` +
      `> 👑 **Fundação:** ${getRoleDisplay(config.fundacaoRoleId)}\n` +
      `> 🛡️ **Direção:** ${getRoleDisplay(config.direcaoRoleId)}\n` +
      `> 👔 **Staff:** ${getRoleDisplay(config.staffRoleId)}\n\n` +
      `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
      `📊 **Estado dos Módulos em Produção:**\n` +
      `> 👋 **Boas-Vindas:** ${statusBadge(config.moduleWelcome ?? true)} | 🚪 **Saídas:** ${statusBadge(config.moduleLeave ?? true)}\n` +
      `> ${SCORE_EMOJIS.VERIFY} **Verificação:** ${statusBadge(config.moduleVerification)}\n` +
      `> ${SCORE_EMOJIS.TICKET} **Tickets & Suporte:** ${statusBadge(config.moduleTickets)}\n` +
      `> ${SCORE_EMOJIS.DUTY} **Ponto de Staff:** ${statusBadge(config.moduleStaffDuty)}\n` +
      `> 📝 **Candidaturas:** ${statusBadge(config.moduleStaffApps)}\n` +
      `> ${SCORE_EMOJIS.SUGGEST} **Sugestões:** ${statusBadge(config.moduleSuggestions)}\n` +
      `> ${SCORE_EMOJIS.DEV} **Bug Tracker:** ${statusBadge(config.moduleBugs)}\n` +
      `> 🌐 **Presença Dinâmica:** \`${presenceStatusLabel} (${config.presenceType || "Watching"})\`\n\n` +
      `*Selecione uma secção no menu abaixo para configurar:*`,
    SCORE_COLORS.PRIMARY
  );

  const selectMenu = new StringSelectMenuBuilder()
    .setCustomId("painel_main_menu")
    .setPlaceholder("🧭 Escolhe a secção que pretendes gerir...")
    .addOptions(
      new StringSelectMenuOptionBuilder()
        .setLabel("Cargos Globais & Permissões")
        .setDescription("Fundação, Direção, Staff, Cidadão, Streamer, Parceiro")
        .setEmoji("👑")
        .setValue("cfg_roles"),
      new StringSelectMenuOptionBuilder()
        .setLabel("Boas-Vindas & Despedidas")
        .setDescription("Canais, mensagens de entrada/saída e variáveis dinâmicas")
        .setEmoji("👋")
        .setValue("cfg_welcome_leave"),
      new StringSelectMenuOptionBuilder()
        .setLabel("Presença Dinâmica do Bot")
        .setDescription("Status (Online/Ausente/DND), atividade e frases rotativas")
        .setEmoji("🌐")
        .setValue("cfg_presence"),
      new StringSelectMenuOptionBuilder()
        .setLabel("Canais de Logs & Testes")
        .setDescription("Auditoria de Moderação, Tickets, Mensagens, Voz e Membros")
        .setEmoji("📜")
        .setValue("cfg_logs"),
      new StringSelectMenuOptionBuilder()
        .setLabel("Sistema de Tickets")
        .setDescription("Categorias de atendimento e canal de transcrições")
        .setEmoji("🎫")
        .setValue("cfg_tickets"),
      new StringSelectMenuOptionBuilder()
        .setLabel("Ponto de Staff (Timecard)")
        .setDescription("Painel de ponto e registo de horas da equipa")
        .setEmoji("⏱️")
        .setValue("cfg_duty"),
      new StringSelectMenuOptionBuilder()
        .setLabel("Candidaturas de Staff")
        .setDescription("Canal de receção e análise de recrutamento")
        .setEmoji("📝")
        .setValue("cfg_apps"),
      new StringSelectMenuOptionBuilder()
        .setLabel("Sugestões & Bug Tracker")
        .setDescription("Votação da comunidade e reporte de falhas técnicas")
        .setEmoji("💡")
        .setValue("cfg_feedback"),
      new StringSelectMenuOptionBuilder()
        .setLabel("Personalizar Textos das Embeds")
        .setDescription("Edita títulos e descrições dos painéis públicos")
        .setEmoji("🎨")
        .setValue("cfg_custom_texts"),
      new StringSelectMenuOptionBuilder()
        .setLabel("Interruptores de Módulos (ON / OFF)")
        .setDescription("Ativa ou desativa qualquer funcionalidade com 1 clique")
        .setEmoji("⚡")
        .setValue("cfg_toggles"),
      new StringSelectMenuOptionBuilder()
        .setLabel("Publicar Painéis Públicos")
        .setDescription("Envia os painéis com botões interativos para os canais")
        .setEmoji("🚀")
        .setValue("cfg_deploy")
    );

  const row = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(selectMenu);

  return { embeds: [embed], components: [row] };
}

export async function execute(interaction: ChatInputCommandInteraction) {
  const member = interaction.member as GuildMember;

  const isMng = await PermissionService.isManagement(member);
  if (!isMng) {
    return interaction.reply({
      content: `${SCORE_EMOJIS.CROSS} Acesso restrito à **Fundação** e **Direção** do Score RP.`,
      ephemeral: true,
    });
  }

  const panelData = await buildMainPanel(interaction.guildId!, interaction.guild ?? undefined);
  await interaction.reply({
    ...panelData,
    ephemeral: true,
  });
}