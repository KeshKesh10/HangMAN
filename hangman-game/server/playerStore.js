import {
  CreateTableCommand,
  DescribeTableCommand,
  DynamoDBClient,
  waitUntilTableExists,
} from '@aws-sdk/client-dynamodb'
import { DynamoDBDocumentClient, GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb'

const DEFAULT_REGION = process.env.AWS_REGION ?? 'us-east-1'
const DEFAULT_TABLE_NAME = process.env.DYNAMO_TABLE_NAME ?? 'HangmanPlayers'

export function sanitizePlayerName(name) {
  return String(name ?? '').trim().replace(/\s+/g, ' ')
}

export function normalizePlayerKey(name) {
  return sanitizePlayerName(name).toLowerCase()
}

export function buildPlayer(name, wins = 0, losses = 0) {
  const cleanName = sanitizePlayerName(name)
  const safeWins = Math.max(0, Number(wins) || 0)
  const safeLosses = Math.max(0, Number(losses) || 0)
  const totalGames = safeWins + safeLosses

  return {
    name: cleanName,
    wins: safeWins,
    losses: safeLosses,
    gamesPlayed: totalGames,
    winPercentage: totalGames ? Math.round((safeWins / totalGames) * 100) : 0,
  }
}

export function createMemoryPlayerStore(seedPlayers = []) {
  const players = new Map()

  for (const player of seedPlayers) {
    const savedPlayer = buildPlayer(player.name, player.wins, player.losses)
    players.set(normalizePlayerKey(savedPlayer.name), savedPlayer)
  }

  return {
    async getPlayer(name) {
      const key = normalizePlayerKey(name)
      return players.get(key) ?? null
    },

    async createPlayer(name) {
      const player = buildPlayer(name)
      const key = normalizePlayerKey(player.name)
      players.set(key, player)
      return player
    },

    async savePlayer(player) {
      const savedPlayer = buildPlayer(player.name, player.wins, player.losses)
      const key = normalizePlayerKey(savedPlayer.name)
      players.set(key, savedPlayer)
      return savedPlayer
    },
  }
}

async function ensureTableExists(client, tableName) {
  try {
    await client.send(new DescribeTableCommand({ TableName: tableName }))
  } catch (error) {
    if (error.name !== 'ResourceNotFoundException') {
      throw error
    }

    await client.send(
      new CreateTableCommand({
        TableName: tableName,
        AttributeDefinitions: [{ AttributeName: 'playerKey', AttributeType: 'S' }],
        KeySchema: [{ AttributeName: 'playerKey', KeyType: 'HASH' }],
        BillingMode: 'PAY_PER_REQUEST',
      }),
    )

    await waitUntilTableExists({ client, maxWaitTime: 20 }, { TableName: tableName })
  }
}

function createDynamoPlayerStore(docClient, tableName) {
  return {
    async getPlayer(name) {
      const key = normalizePlayerKey(name)
      const result = await docClient.send(
        new GetCommand({
          TableName: tableName,
          Key: { playerKey: key },
        }),
      )

      if (!result.Item) {
        return null
      }

      return buildPlayer(result.Item.name, result.Item.wins, result.Item.losses)
    },

    async createPlayer(name) {
      const player = buildPlayer(name)

      await docClient.send(
        new PutCommand({
          TableName: tableName,
          Item: {
            playerKey: normalizePlayerKey(player.name),
            name: player.name,
            wins: player.wins,
            losses: player.losses,
          },
        }),
      )

      return player
    },

    async savePlayer(player) {
      const savedPlayer = buildPlayer(player.name, player.wins, player.losses)

      await docClient.send(
        new PutCommand({
          TableName: tableName,
          Item: {
            playerKey: normalizePlayerKey(savedPlayer.name),
            name: savedPlayer.name,
            wins: savedPlayer.wins,
            losses: savedPlayer.losses,
          },
        }),
      )

      return savedPlayer
    },
  }
}

export async function createPlayerStoreFromEnv() {
  const useDynamo =
    process.env.USE_DYNAMO === 'true' ||
    Boolean(process.env.DYNAMO_ENDPOINT) ||
    Boolean(process.env.DYNAMO_TABLE_NAME)

  if (!useDynamo) {
    return createMemoryPlayerStore()
  }

  const config = {
    region: DEFAULT_REGION,
  }

  if (process.env.DYNAMO_ENDPOINT) {
    config.endpoint = process.env.DYNAMO_ENDPOINT
    config.credentials = {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID ?? 'local',
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? 'local',
    }
  }

  const client = new DynamoDBClient(config)

  if (process.env.AUTO_CREATE_TABLE === 'true') {
    await ensureTableExists(client, DEFAULT_TABLE_NAME)
  }

  const docClient = DynamoDBDocumentClient.from(client, {
    marshallOptions: {
      removeUndefinedValues: true,
    },
  })

  return createDynamoPlayerStore(docClient, DEFAULT_TABLE_NAME)
}
