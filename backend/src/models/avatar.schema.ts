import mongoose, { Schema, Document } from 'mongoose';

export interface IAvatar extends Document {
  _id: string;
  name: string;
  imageUrl: string;
  color?: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

const AvatarSchema = new Schema<IAvatar>({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 50
  },
  imageUrl: {
    type: String,
    required: true,
    trim: true
  },
  color: {
    type: String,
    default: '#3B82F6',
    match: /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/
  },
  description: {
    type: String,
    maxlength: 200,
    default: ''
  }
}, {
  timestamps: true
});

export default mongoose.model<IAvatar>('Avatar', AvatarSchema);