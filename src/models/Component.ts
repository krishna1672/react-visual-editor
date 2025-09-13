import mongoose, { Schema, Document } from 'mongoose';

export interface IComponent extends Document {
  id: string;
  name: string;
  code: string;
  serializedComponent: {
    type: string;
    props: Record<string, unknown>;
    children: (any | string)[];
    id: string;
  };
  userId: string;
  createdAt: Date;
  updatedAt: Date;
  tags?: string[];
  isPublic?: boolean;
  description?: string;
}

const SerializedElementSchema = new Schema({
  type: { type: String, required: true },
  props: { type: Schema.Types.Mixed, default: {} },
  children: [{ type: Schema.Types.Mixed }],
  id: { type: String, required: true },
}, { _id: false });

const ComponentSchema: Schema = new Schema({
  id: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
  },
  code: {
    type: String,
    required: true,
  },
  serializedComponent: {
    type: SerializedElementSchema,
    required: true,
  },
  userId: {
    type: String,
    required: true,
    index: true,
    ref: 'User',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
  tags: [{
    type: String,
    trim: true,
  }],
  isPublic: {
    type: Boolean,
    default: false,
  },
  description: {
    type: String,
    trim: true,
  },
});

// Update updatedAt on every save
ComponentSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// Compound index for efficient user queries
ComponentSchema.index({ userId: 1, createdAt: -1 });
ComponentSchema.index({ isPublic: 1, createdAt: -1 });

// Avoid re-compilation during development
export default mongoose.models.Component || mongoose.model<IComponent>('Component', ComponentSchema);