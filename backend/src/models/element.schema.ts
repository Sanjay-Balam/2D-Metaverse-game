import mongoose, { Schema, Document } from 'mongoose';

export interface IElement extends Document {
  _id: string;
  name: string;
  width: number;
  height: number;
  static: boolean;
  imageUrl: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ElementSchema = new Schema<IElement>({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  width: {
    type: Number,
    required: true,
    min: 1,
    max: 500
  },
  height: {
    type: Number,
    required: true,
    min: 1,
    max: 500
  },
  static: {
    type: Boolean,
    required: true,
    default: false
  },
  imageUrl: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    maxlength: 500,
    default: ''
  }
}, {
  timestamps: true
});

export default mongoose.model<IElement>('Element', ElementSchema);