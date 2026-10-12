import { Client, GatewayIntentBits, Partials } from "discord.js";
import dotenv from "dotenv";
import { onReady } from "./events/ready";
import { onInteractionCreate } from "./events/interactionCreate";
import { onGuildMemberAdd } from "./events/guildMemberAdd";
import { onGuildMemberRemove } from "./events/guildMemberRemove";
import { onMessageDelete } from "./events/messageDelete";

// Carregar variáveis de ambiente a partir do .env
dotenv.config();

// Inicialização do cliente Discord com todos os intents necessários
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildPresences,
  ],
  partials: [
    Partials.Message,
    Partials.Channel,
    Partials.GuildMember,
    Partials.User,
  ],
});

// Registo dos Eventos Principais
client.once("ready", () => onReady(client));
client.on("interactionCreate", onInteractionCreate);
client.on("guildMemberAdd", onGuildMemberAdd);
client.on("guildMemberRemove", onGuildMemberRemove);
client.on("messageDelete", onMessageDelete);

// Tratamento global de erros para evitar que o bot encerre repentinamente
process.on("unhandledRejection", (reason, promise) => {
  console.error("[SCORE RP - ERRO NÃO TRATADO]:", reason);
});

process.on("uncaughtException", (error) => {
  console.error("[SCORE RP - EXCEÇÃO CRÍTICA]:", error);
});

// Verificação do Token e Conexão ao Discord
const token = process.env.DISCORD_TOKEN;
if (!token) {
  console.error("[ERRO CRÍTICO] DISCORD_TOKEN não está definido no ficheiro .env!");
  process.exit(1);
}

client.login(token);