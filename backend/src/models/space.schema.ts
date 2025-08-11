import mongoose, { Schema, Document, Types } from 'mongoose';

export interface ISpaceElement {
  elementId: string;
  x: number;
  y: number;
}

export interface ISpace extends Document {
  _id: string;
  name: string;
  width: number;
  height: number;
  thumbnail?: string;
  creatorId: string;
  elements: ISpaceElement[];
  createdAt: Date;
  updatedAt: Date;
}

const SpaceElementSchema = new Schema({
  elementId: {
    type: String,
    required: true
  },
  x: {
    type: Number,
    required: true,
    min: 0
  },
  y: {
    type: Number,
    required: true,
    min: 0
  }
});

const SpaceSchema = new Schema<ISpace>({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  width: {
    type: Number,
    required: true,
    default: 1000,
    min: 100,
    max: 5000
  },
  height: {
    type: Number,
    required: true,
    default: 1000,
    min: 100,
    max: 5000
  },
  thumbnail: {
    type: String,
    default: null
  },
  creatorId: {
    type: String,
    required: true,
    ref: 'User'
  },
  elements: {
    type: [SpaceElementSchema],
    default: []
  }
}, {
  timestamps: true
});

export default mongoose.model<ISpace>('Space', SpaceSchema);