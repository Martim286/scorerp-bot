import {
  StringSelectMenuInteraction,
  ChannelType,
  PermissionsBitField,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  TextChannel,
} from "discord.js";
import prisma from "../../database/prisma";
import { ConfigService } from "../../database/configService";
import { createScoreEmbed, SCORE_COLORS, SCORE_EMOJIS } from "../../utils/theme";

export async function handleTicketOpen(interaction: StringSelectMenuInteraction) {
  const categoryKey = interaction.values[0];
  const user = interaction.user;
  const guild = interaction.guild!;
  const config = await ConfigService.getConfig(guild.id);

  if (!config.moduleTickets) {
    return interaction.reply({
      content: `${SCORE_EMOJIS.CROSS} O sistema de tickets está temporariamente desativado pela Direção.`,
      ephemeral: true,
    });
  }

  // Verificar se o jogador já tem um ticket aberto
  const existingTicket = await prisma.ticket.findFirst({
    where: {
      guildId: guild.id,
      userId: user.id,
      status: "OPEN",
    },
  });

  if (existingTicket) {
    return interaction.reply({
      content: `${SCORE_EMOJIS.WARN} Já possuis um ticket aberto em <#${existingTicket.channelId}>! Fecha o anterior antes de abrir outro.`,
      ephemeral: true,
    });
  }

  await interaction.deferReply({ ephemeral: true });

  const categoryNames: Record<string, string> = {
    ticket_duvidas: "Dúvidas Gerais",
    ticket_denuncias: "Denúncias RP",
    ticket_vip: "Loja VIP",
    ticket_direcao: "Direção",
  };

  const categoryLabel = categoryNames[categoryKey] || "Atendimento";

  // Permissões do canal privado
  const permissionOverwrites: any[] = [
    {
      id: guild.roles.everyone.id,
      deny: [PermissionsBitField.Flags.ViewChannel],
    },
    {
      id: user.id,
      allow: [
        PermissionsBitField.Flags.ViewChannel,
        PermissionsBitField.Flags.SendMessages,
        PermissionsBitField.Flags.AttachFiles,
        PermissionsBitField.Flags.ReadMessageHistory,
      ],
    },
  ];

  // Adiciona a Staff ou Direção com base na categoria
  if (categoryKey === "ticket_direcao" || categoryKey === "ticket_vip") {
    if (config.direcaoRoleId) {
      permissionOverwrites.push({
        id: config.direcaoRoleId,
        allow: [
          PermissionsBitField.Flags.ViewChannel,
          PermissionsBitField.Flags.SendMessages,
          PermissionsBitField.Flags.AttachFiles,
        ],
      });
    }
    if (config.fundacaoRoleId) {
      permissionOverwrites.push({
        id: config.fundacaoRoleId,
        allow: [
          PermissionsBitField.Flags.ViewChannel,
          PermissionsBitField.Flags.SendMessages,
          PermissionsBitField.Flags.AttachFiles,
        ],
      });
    }
  } else {
    // Para dúvidas ou denúncias, a Staff geral tem acesso
    if (config.staffRoleId) {
      permissionOverwrites.push({
        id: config.staffRoleId,
        allow: [
          PermissionsBitField.Flags.ViewChannel,
          PermissionsBitField.Flags.SendMessages,
          PermissionsBitField.Flags.AttachFiles,
        ],
      });
    }
  }

  const channelName = `ticket-${user.username.toLowerCase().replace(/[^a-z0-9]/g, "")}`;

  const ticketChannel = await guild.channels.create({
    name: channelName,
    type: ChannelType.GuildText,
    parent: config.ticketCategoryId || undefined,
    permissionOverwrites,
  });

  // Grava o ticket no Neon PostgreSQL via Prisma
  const savedTicket = await prisma.ticket.create({
    data: {
      guildId: guild.id,
      channelId: ticketChannel.id,
      userId: user.id,
      category: categoryKey,
      status: "OPEN",
    },
  });

  // Mensagem inicial de controlo dentro do ticket
  const welcomeTicketEmbed = createScoreEmbed(
    `${SCORE_EMOJIS.TICKET} TICKET DE ATENDIMENTO • ${categoryLabel.toUpperCase()}`,
    `Olá <@${user.id}>, bem-vindo ao teu ticket de suporte!\n\n` +
      `> 👤 **Autor:** <@${user.id}> (${user.id})\n` +
      `> 📂 **Categoria:** \`${categoryLabel}\`\n` +
      `> 🆔 **Número:** \`#${savedTicket.id}\`\n\n` +
      `Descreve detalhadamente a tua situação e anexa clipes/provas se aplicável.\n` +
      `Um membro da equipa irá atender-te assim que possível.`,
    SCORE_COLORS.PRIMARY
  );

  const ticketActions = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`ticket_claim_${savedTicket.id}`)
      .setLabel("Assumir Ticket")
      .setStyle(ButtonStyle.Success)
      .setEmoji("🙋‍♂️"),
    new ButtonBuilder()
      .setCustomId(`ticket_close_${savedTicket.id}`)
      .setLabel("Fechar Ticket")
      .setStyle(ButtonStyle.Danger)
      .setEmoji("🔒")
  );

  await (ticketChannel as TextChannel).send({
    content: `<@${user.id}>`,
    embeds: [welcomeTicketEmbed],
    components: [ticketActions],
  });

  await interaction.editReply({
    content: `${SCORE_EMOJIS.VERIFY} O teu ticket foi aberto com sucesso em <#${ticketChannel.id}>!`,
  });
}