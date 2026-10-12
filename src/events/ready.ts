import { Client, REST, Routes } from "discord.js";
import * as painelCommand from "../commands/painel";
import { PresenceService } from "../services/presenceService";

export async function onReady(client: Client) {
  console.log(`[SCORE RP] Bot online como ${client.user?.tag}!`);

  // Inicia o ciclo de Presença Dinâmica oficial configurado pela Direção
  try {
    PresenceService.startPresenceLoop(client, 20);
    console.log("[SCORE RP] Sistema de Presença Dinâmica iniciado com sucesso!");
  } catch (err) {
    console.error("[SCORE RP] Erro ao iniciar presença dinâmica:", err);
  }

  // Registo automático dos comandos Slash no servidor
  try {
    const token = process.env.DISCORD_TOKEN!;
    const clientId = process.env.CLIENT_ID!;
    const guildId = process.env.GUILD_ID!;

    if (token && clientId && guildId) {
      const rest = new REST({ version: "10" }).setToken(token);
      const commands = [painelCommand.data.toJSON()];

      console.log("[SCORE RP] A registar comandos Slash no Discord...");
      await rest.put(Routes.applicationGuildCommands(clientId, guildId), {
        body: commands,
      });
      console.log("[SCORE RP] Comandos Slash registados com sucesso!");
    } else {
      console.warn(
        "[AVISO] Variáveis DISCORD_TOKEN, CLIENT_ID ou GUILD_ID em falta no .env. Comandos Slash não registados."
      );
    }
  } catch (error) {
    console.error("[SCORE RP] Erro ao registar comandos Slash:", error);
  }
}