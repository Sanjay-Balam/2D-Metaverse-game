import mongoose from 'mongoose';
import UserModel from '../models/user.schema';
import SpaceModel from '../models/space.schema';
import ElementModel from '../models/element.schema';
import AvatarModel from '../models/avatar.schema';

// Extend your existing model map with game-specific models
const gameModelMap: { [key: string]: mongoose.Model<any> } = {
  Users: UserModel,
  Spaces: SpaceModel,
  Elements: ElementModel,
  Avatars: AvatarModel,
};

// Error classes
class NotFoundError extends Error {
  status: number;
  constructor(message: string) {
    super(message);
    this.name = "NotFoundError";
    this.status = 404;
  }
}

class ValidationError extends Error {
  status: number;
  details: any;
  constructor(message: string, details?: any) {
    super(message);
    this.name = "ValidationError";
    this.status = 400;
    this.details = details;
  }
}

// Cache for database connections
const dbConnections: { [dbName: string]: mongoose.Connection } = {};

// Helper to get or create a connection for a database
export async function getDbConnection(dbName: string): Promise<mongoose.Connection> {
  if (dbConnections[dbName]) return dbConnections[dbName];
  
  const uri = process.env.MONGODB_URL || "mongodb://localhost:27017/metaverse-game";
  
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(uri);
  }
  
  const conn = mongoose.connection.useDb(dbName, { useCache: true });
  dbConnections[dbName] = conn;
  return conn;
}

// Helper to get a model for a specific connection
export function getModel(conn: mongoose.Connection, tableName: string) {
  const schema = gameModelMap[tableName]?.schema;
  if (!schema) throw new NotFoundError(`No schema for table: ${tableName}`);
  
  return conn.models[tableName] || conn.model(tableName, schema, tableName);
}

function convertStringsToObjectIdsAndDates(obj: any, schema: mongoose.Schema<any>) {
  if (!obj || typeof obj !== "object") return obj;

  for (const key of Object.keys(obj)) {
    const schemaType = schema.path(key);

    // Handle _id field specially
    if (key === "_id") {
      if (typeof obj[key] === "string" && mongoose.Types.ObjectId.isValid(obj[key])) {
        obj[key] = new mongoose.Types.ObjectId(obj[key]);
      }
      if (Array.isArray(obj[key])) {
        obj[key] = obj[key].map((v: any) =>
          typeof v === "string" && mongoose.Types.ObjectId.isValid(v)
            ? new mongoose.Types.ObjectId(v)
            : v
        );
      }
    }
    // Handle direct ObjectId fields
    else if (
      schemaType &&
      (schemaType.instance === "ObjectID" || schemaType.instance === "ObjectId")
    ) {
      if (typeof obj[key] === "string" && mongoose.Types.ObjectId.isValid(obj[key])) {
        obj[key] = new mongoose.Types.ObjectId(obj[key]);
      }
    }
    // Handle Date fields
    else if (schemaType && schemaType.instance === "Date") {
      if (typeof obj[key] === "string") {
        obj[key] = new Date(obj[key]);
      }
    }
    // Recursively handle nested objects
    else if (typeof obj[key] === "object" && obj[key] !== null) {
      obj[key] = convertStringsToObjectIdsAndDates(obj[key], schema);
    }
  }
  return obj;
}

export const gameService = {
  // Game-specific user operations
  createUser: async (database: string, userData: any) => {
    try {
      const conn = await getDbConnection(database);
      const Model = getModel(conn, 'Users');
      
      const convertedData = convertStringsToObjectIdsAndDates(userData, Model.schema);
      const doc = new Model(convertedData);
      const result = await doc.save();
      return { success: true, data: result };
    } catch (error: any) {
      if (error.name === "ValidationError" || error.code === 11000) {
        return {
          success: false,
          error: "Validation failed",
          details: error.message
        };
      }
      return { success: false, error: error.message || "Failed to create user" };
    }
  },

  findUserByUsername: async (database: string, username: string) => {
    try {
      const conn = await getDbConnection(database);
      const Model = getModel(conn, 'Users');
      const result = await Model.findOne({ username });
      
      if (!result) throw new NotFoundError(`User not found: ${username}`);
      return { success: true, data: result };
    } catch (error: any) {
      if (error instanceof NotFoundError) {
        return { success: false, error: error.message, status: error.status };
      }
      return { success: false, error: error.message || "Failed to find user" };
    }
  },

  findUserById: async (database: string, userId: string) => {
    try {
      const conn = await getDbConnection(database);
      const Model = getModel(conn, 'Users');
      const result = await Model.findById(userId).select('-password');
      
      if (!result) throw new NotFoundError(`User not found: ${userId}`);
      return { success: true, data: result };
    } catch (error: any) {
      if (error instanceof NotFoundError) {
        return { success: false, error: error.message, status: error.status };
      }
      return { success: false, error: error.message || "Failed to find user" };
    }
  },

  // Space operations
  createSpace: async (database: string, spaceData: any) => {
    try {
      const conn = await getDbConnection(database);
      const Model = getModel(conn, 'Spaces');
      
      const convertedData = convertStringsToObjectIdsAndDates(spaceData, Model.schema);
      const doc = new Model(convertedData);
      const result = await doc.save();
      return { success: true, data: result };
    } catch (error: any) {
      if (error.name === "ValidationError") {
        return {
          success: false,
          error: "Validation failed",
          details: error.message
        };
      }
      return { success: false, error: error.message || "Failed to create space" };
    }
  },

  getUserSpaces: async (database: string, creatorId: string) => {
    try {
      const conn = await getDbConnection(database);
      const Model = getModel(conn, 'Spaces');
      const result = await Model.find({ creatorId }).sort({ createdAt: -1 });
      
      return { success: true, data: result };
    } catch (error: any) {
      return { success: false, error: error.message || "Failed to get user spaces" };
    }
  },

  getSpaceById: async (database: string, spaceId: string) => {
    try {
      const conn = await getDbConnection(database);
      const Model = getModel(conn, 'Spaces');
      const result = await Model.findById(spaceId);
      
      if (!result) throw new NotFoundError(`Space not found: ${spaceId}`);
      return { success: true, data: result };
    } catch (error: any) {
      if (error instanceof NotFoundError) {
        return { success: false, error: error.message, status: error.status };
      }
      return { success: false, error: error.message || "Failed to get space" };
    }
  },

  // Element operations
  getAllElements: async (database: string) => {
    try {
      const conn = await getDbConnection(database);
      const Model = getModel(conn, 'Elements');
      const result = await Model.find().sort({ createdAt: -1 });
      
      return { success: true, data: result };
    } catch (error: any) {
      return { success: false, error: error.message || "Failed to get elements" };
    }
  },

  // Avatar operations
  getAllAvatars: async (database: string) => {
    try {
      const conn = await getDbConnection(database);
      const Model = getModel(conn, 'Avatars');
      const result = await Model.find().sort({ createdAt: -1 });
      
      return { success: true, data: result };
    } catch (error: any) {
      return { success: false, error: error.message || "Failed to get avatars" };
    }
  },

  getAvatarById: async (database: string, avatarId: string) => {
    try {
      const conn = await getDbConnection(database);
      const Model = getModel(conn, 'Avatars');
      const result = await Model.findById(avatarId);
      
      if (!result) throw new NotFoundError(`Avatar not found: ${avatarId}`);
      return { success: true, data: result };
    } catch (error: any) {
      if (error instanceof NotFoundError) {
        return { success: false, error: error.message, status: error.status };
      }
      return { success: false, error: error.message || "Failed to get avatar" };
    }
  },

  // Generic operations (extending your existing service)
  createResource: async (database: string, tableName: string, body: any) => {
    try {
      const conn = await getDbConnection(database);
      const Model = getModel(conn, tableName);
      
      const convertedBody = convertStringsToObjectIdsAndDates(body, Model.schema);
      const doc = new Model(convertedBody);
      const result = await doc.save();
      return { success: true, data: result };
    } catch (error: any) {
      if (error.name === "ValidationError") {
        return {
          success: false,
          error: "Validation failed",
          details: error.errors || error.message
        };
      }
      if (error instanceof NotFoundError) {
        return { success: false, error: error.message, status: error.status };
      }
      return { success: false, error: error.message || "Failed to create resource" };
    }
  },

  searchResource: async (database: string, tableName: string, queryBody: any = {}) => {
    try {
      const conn = await getDbConnection(database);
      const Model = getModel(conn, tableName);

      const { filter = {}, sort = { _id: -1 }, project, page = 1, pageSize = 20 } = queryBody;
      const convertedFilter = convertStringsToObjectIdsAndDates({ ...filter }, Model.schema);
      const skip = (page - 1) * pageSize;

      const pipeline: any[] = [];

      if (convertedFilter && Object.keys(convertedFilter).length > 0) {
        pipeline.push({ $match: convertedFilter });
      }

      if (sort) {
        pipeline.push({ $sort: sort });
      }

      if (project) {
        pipeline.push({ $project: project });
      }

      pipeline.push({
        $facet: {
          data: [{ $skip: skip }, { $limit: pageSize }],
          total: [{ $count: "count" }]
        }
      });

      const [result] = await Model.aggregate(pipeline);
      const data = result.data;
      const total = result.total.length > 0 ? result.total[0].count : 0;
      const totalPages = Math.ceil(total / pageSize);

      return {
        success: true,
        data,
        pagination: { page, pageSize, total, totalPages }
      };
    } catch (error: any) {
      if (error instanceof NotFoundError) {
        return { success: false, error: error.message, status: error.status };
      }
      return { success: false, error: error.message || "Failed to search resource" };
    }
  }
};

export default gameService;