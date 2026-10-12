import { Interaction } from "discord.js";
import * as painelCommand from "../commands/painel";
import { handlePainelSelect } from "../components/selectMenus/painelSelect";
import {
  handleRoleTargetSelect,
  handleRoleSave,
  handleLogTargetSelect,
  handleChannelSave,
} from "../components/selectMenus/channelRoleHandlers";
import { handlePainelButton } from "../components/buttons/painelButtons";
import { handleTicketOpen } from "../components/selectMenus/ticketSelect";
import { handlePublicButton } from "../components/buttons/publicButtons";
import {
  handleModalSubmit,
  showEditTextModal,
  showEditWelcomeModal,
  showEditLeaveModal,
  showAddPresenceModal,
} from "../components/modals/modalHandlers";
import { ConfigService } from "../database/configService";
import { PresenceService } from "../services/presenceService";
import { SCORE_EMOJIS } from "../utils/theme";

export async function onInteractionCreate(interaction: Interaction) {
  try {
    // 1. Comandos Slash (/painel)
    if (interaction.isChatInputCommand()) {
      if (interaction.commandName === "painel") {
        await painelCommand.execute(interaction);
      }
      return;
    }

    // 2. Menus de Seleção de Texto (StringSelectMenu)
    if (interaction.isStringSelectMenu()) {
      const customId = interaction.customId;

      if (customId === "painel_main_menu") {
        await handlePainelSelect(interaction);
      } else if (customId === "select_role_target") {
        await handleRoleTargetSelect(interaction);
      } else if (customId === "select_log_target") {
        await handleLogTargetSelect(interaction);
      } else if (customId === "select_custom_text_target") {
        await showEditTextModal(interaction);
      } else if (customId === "menu_presence_status") {
        const newStatus = interaction.values[0];
        await ConfigService.updateConfig(interaction.guildId!, {
          presenceStatus: newStatus,
        });
        await PresenceService.updatePresenceNow(interaction.client);
        await interaction.reply({
          content: `${SCORE_EMOJIS.VERIFY} Status da presença alterado para **${newStatus.toUpperCase()}**!`,
          ephemeral: true,
        });
      } else if (customId === "menu_presence_type") {
        const newType = interaction.values[0];
        await ConfigService.updateConfig(interaction.guildId!, {
          presenceType: newType,
        });
        await PresenceService.updatePresenceNow(interaction.client);
        await interaction.reply({
          content: `${SCORE_EMOJIS.VERIFY} Tipo de atividade alterado para **${newType}**!`,
          ephemeral: true,
        });
      } else if (customId === "menu_open_ticket") {
        await handleTicketOpen(interaction);
      }
      return;
    }

    // 3. Menus Nativos de Seleção de Cargos (RoleSelectMenu)
    if (interaction.isRoleSelectMenu()) {
      if (interaction.customId.startsWith("save_role_")) {
        await handleRoleSave(interaction);
      }
      return;
    }

    // 4. Menus Nativos de Seleção de Canais (ChannelSelectMenu)
    if (interaction.isChannelSelectMenu()) {
      if (interaction.customId === "set_leave_channel") {
        const selectedChannel = interaction.channels.first();
        if (selectedChannel) {
          await ConfigService.updateConfig(interaction.guildId!, {
            leaveChannelId: selectedChannel.id,
          });
          return interaction.reply({
            content: `${SCORE_EMOJIS.VERIFY} Canal de Despedidas / Saídas definido para <#${selectedChannel.id}>!`,
            ephemeral: true,
          });
        }
      }
      await handleChannelSave(interaction);
      return;
    }

    // 5. Botões Interativos (Painel e Públicos)
    if (interaction.isButton()) {
      const customId = interaction.customId;

      if (customId === "btn_edit_welcome_msg") {
        await showEditWelcomeModal(interaction);
        return;
      }

      if (customId === "btn_edit_leave_msg") {
        await showEditLeaveModal(interaction);
        return;
      }

      if (customId === "btn_add_presence_text") {
        await showAddPresenceModal(interaction);
        return;
      }

      if (
        customId === "btn_painel_back" ||
        customId.startsWith("toggle_") ||
        customId.startsWith("deploy_panel_") ||
        customId.startsWith("test_log_") ||
        customId === "btn_test_welcome" ||
        customId === "btn_test_leave" ||
        customId === "btn_refresh_presence" ||
        customId === "btn_clear_presence_texts"
      ) {
        await handlePainelButton(interaction);
      } else {
        await handlePublicButton(interaction);
      }
      return;
    }

    // 6. Formulários Pop-up (Modals)
    if (interaction.isModalSubmit()) {
      await handleModalSubmit(interaction);
      return;
    }
  } catch (error) {
    console.error("[ERRO DE INTERAÇÃO]:", error);

    const errorMessage = "❌ Ocorreu um erro interno ao processar a tua ação. Tenta novamente.";
    if (interaction.isRepliable()) {
      if (interaction.deferred || interaction.replied) {
        await interaction.followUp({ content: errorMessage, ephemeral: true }).catch(() => {});
      } else {
        await interaction.reply({ content: errorMessage, ephemeral: true }).catch(() => {});
      }
    }
  }
}