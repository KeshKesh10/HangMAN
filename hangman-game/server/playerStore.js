import {
  CreateTableCommand,
  DescribeTableCommand,
  DynamoDBClient,
  waitUntilTableExists,
} from '@aws-sdk/client-dynamodb'
import { DynamoDBDocumentClient, GetCommand, PutCommand, ScanCommand } from '@aws-sdk/lib-dynamodb'
import { createHash, randomUUID } from 'node:crypto'

const DEFAULT_REGION = process.env.AWS_REGION ?? 'us-east-1'
const DEFAULT_TABLE_NAME = process.env.DYNAMO_TABLE_NAME ?? 'HangmanPlayers'

export function sanitizePlayerName(name) {
  return String(name ?? '').trim().replace(/\s+/g, ' ')
}

export function normalizePlayerKey(name) {
  return sanitizePlayerName(name).toLowerCase()
}

function sanitizePin(pin) {
  return String(pin ?? '').trim()
}

function hashPin(pin) {
  return createHash('sha256').update(pin).digest('hex')
}

function buildStoreError(message, status) {
  const error = new Error(message)
  error.status = status
  return error
}

function toPublicPlayer(record) {
  return buildPlayer(record.name, record.wins, record.losses, record.id)
}

function buildAccountRecord(name, pin, wins = 0, losses = 0, id = randomUUID()) {
  const publicPlayer = buildPlayer(name, wins, losses, id)

  return {
    id: publicPlayer.id,
    name: publicPlayer.name,
    nameKey: normalizePlayerKey(publicPlayer.name),
    pinHash: hashPin(pin),
    wins: publicPlayer.wins,
    losses: publicPlayer.losses,
  }
}

export function buildPlayer(name, wins = 0, losses = 0, id = randomUUID()) {
  const cleanName = sanitizePlayerName(name)
  const safeWins = Math.max(0, Number(wins) || 0)
  const safeLosses = Math.max(0, Number(losses) || 0)
  const totalGames = safeWins + safeLosses

  return {
    id,
    name: cleanName,
    wins: safeWins,
    losses: safeLosses,
    gamesPlayed: totalGames,
    winPercentage: totalGames ? Math.round((safeWins / totalGames) * 100) : 0,
  }
}

export function createMemoryPlayerStore(seedPlayers = []) {
  const playersById = new Map()
  const playerIdsByNameKey = new Map()

  for (const player of seedPlayers) {
    const pin = sanitizePin(player.pin ?? player.password ?? '0000')
    const record = buildAccountRecord(player.name, pin, player.wins, player.losses, player.id)
    playersById.set(record.id, record)
    playerIdsByNameKey.set(record.nameKey, record.id)
  }

  return {
    async getPlayer(id) {
      const record = playersById.get(String(id ?? ''))
      return record ? toPublicPlayer(record) : null
    },

    async createPlayer(name, pin) {
      const cleanName = sanitizePlayerName(name)
      const cleanPin = sanitizePin(pin)
      const nameKey = normalizePlayerKey(cleanName)

      if (playerIdsByNameKey.has(nameKey)) {
        throw buildStoreError('That name is already taken. Log in instead.', 409)
      }

      const record = buildAccountRecord(cleanName, cleanPin)
      playersById.set(record.id, record)
      playerIdsByNameKey.set(record.nameKey, record.id)
      return toPublicPlayer(record)
    },

    async authenticatePlayer(name, pin) {
      const nameKey = normalizePlayerKey(name)
      const id = playerIdsByNameKey.get(nameKey)

      if (!id) {
        throw buildStoreError('No account found for that name.', 404)
      }

      const record = playersById.get(id)

      if (!record || record.pinHash !== hashPin(pin)) {
        throw buildStoreError('Invalid name or PIN.', 401)
      }

      return toPublicPlayer(record)
    },

    async renamePlayer(id, nextName) {
      const cleanId = String(id ?? '')
      const record = playersById.get(cleanId)

      if (!record) {
        throw buildStoreError('Player not found', 404)
      }

      const cleanName = sanitizePlayerName(nextName)
      const nextNameKey = normalizePlayerKey(cleanName)
      const ownerId = playerIdsByNameKey.get(nextNameKey)

      if (ownerId && ownerId !== cleanId) {
        throw buildStoreError('That name is already taken. Choose another.', 409)
      }

      playerIdsByNameKey.delete(record.nameKey)

      const updatedRecord = {
        ...record,
        name: cleanName,
        nameKey: nextNameKey,
      }

      playersById.set(cleanId, updatedRecord)
      playerIdsByNameKey.set(updatedRecord.nameKey, cleanId)

      return toPublicPlayer(updatedRecord)
    },

    async savePlayer(player) {
      const cleanId = String(player?.id ?? '')
      const existingRecord = playersById.get(cleanId)

      if (!existingRecord) {
        throw buildStoreError('Player not found', 404)
      }

      const savedPlayer = buildPlayer(player.name, player.wins, player.losses, player.id)
      const updatedRecord = {
        ...existingRecord,
        name: savedPlayer.name,
        nameKey: normalizePlayerKey(savedPlayer.name),
        wins: savedPlayer.wins,
        losses: savedPlayer.losses,
      }

      playersById.set(cleanId, updatedRecord)
      return toPublicPlayer(updatedRecord)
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
        AttributeDefinitions: [{ AttributeName: 'playerId', AttributeType: 'S' }],
        KeySchema: [{ AttributeName: 'playerId', KeyType: 'HASH' }],
        BillingMode: 'PAY_PER_REQUEST',
      }),
    )

    await waitUntilTableExists(
      { client, minDelay: 1, maxDelay: 5, maxWaitTime: 30 },
      { TableName: tableName },
    )
  }
}

function createDynamoPlayerStore(docClient, tableName) {
  async function getRawPlayerById(id) {
    const result = await docClient.send(
      new GetCommand({
        TableName: tableName,
        Key: { playerId: String(id ?? '') },
      }),
    )

    if (!result.Item) {
      return null
    }

    return {
      id: result.Item.playerId,
      name: result.Item.name,
      nameKey: result.Item.nameKey,
      pinHash: result.Item.pinHash,
      wins: result.Item.wins,
      losses: result.Item.losses,
    }
  }

  async function getRawPlayerByNameKey(nameKey) {
    const result = await docClient.send(
      new ScanCommand({
        TableName: tableName,
        FilterExpression: '#nameKey = :nameKey',
        ExpressionAttributeNames: {
          '#nameKey': 'nameKey',
        },
        ExpressionAttributeValues: {
          ':nameKey': nameKey,
        },
        Limit: 1,
      }),
    )

    const item = result.Items?.[0]

    if (!item) {
      return null
    }

    return {
      id: item.playerId,
      name: item.name,
      nameKey: item.nameKey,
      pinHash: item.pinHash,
      wins: item.wins,
      losses: item.losses,
    }
  }

  return {
    async getPlayer(id) {
      const rawPlayer = await getRawPlayerById(id)
      return rawPlayer ? toPublicPlayer(rawPlayer) : null
    },

    async createPlayer(name, pin) {
      const cleanName = sanitizePlayerName(name)
      const cleanPin = sanitizePin(pin)
      const nameKey = normalizePlayerKey(cleanName)
      const existing = await getRawPlayerByNameKey(nameKey)

      if (existing) {
        throw buildStoreError('That name is already taken. Log in instead.', 409)
      }

      const account = buildAccountRecord(cleanName, cleanPin)

      await docClient.send(
        new PutCommand({
          TableName: tableName,
          Item: {
            playerId: account.id,
            name: account.name,
            nameKey: account.nameKey,
            pinHash: account.pinHash,
            wins: account.wins,
            losses: account.losses,
          },
        }),
      )

      return toPublicPlayer(account)
    },

    async authenticatePlayer(name, pin) {
      const nameKey = normalizePlayerKey(name)
      const rawPlayer = await getRawPlayerByNameKey(nameKey)

      if (!rawPlayer) {
        throw buildStoreError('No account found for that name.', 404)
      }

      if (rawPlayer.pinHash !== hashPin(pin)) {
        throw buildStoreError('Invalid name or PIN.', 401)
      }

      return toPublicPlayer(rawPlayer)
    },

    async renamePlayer(id, nextName) {
      const rawPlayer = await getRawPlayerById(id)

      if (!rawPlayer) {
        throw buildStoreError('Player not found', 404)
      }

      const cleanName = sanitizePlayerName(nextName)
      const nextNameKey = normalizePlayerKey(cleanName)
      const existing = await getRawPlayerByNameKey(nextNameKey)

      if (existing && existing.id !== rawPlayer.id) {
        throw buildStoreError('That name is already taken. Choose another.', 409)
      }

      const updated = {
        ...rawPlayer,
        name: cleanName,
        nameKey: nextNameKey,
      }

      await docClient.send(
        new PutCommand({
          TableName: tableName,
          Item: {
            playerId: updated.id,
            name: updated.name,
            nameKey: updated.nameKey,
            pinHash: updated.pinHash,
            wins: updated.wins,
            losses: updated.losses,
          },
        }),
      )

      return toPublicPlayer(updated)
    },

    async savePlayer(player) {
      const rawPlayer = await getRawPlayerById(player.id)

      if (!rawPlayer) {
        throw buildStoreError('Player not found', 404)
      }

      const savedPlayer = buildPlayer(rawPlayer.name, player.wins, player.losses, player.id)

      await docClient.send(
        new PutCommand({
          TableName: tableName,
          Item: {
            playerId: savedPlayer.id,
            name: savedPlayer.name,
            nameKey: rawPlayer.nameKey,
            pinHash: rawPlayer.pinHash,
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
