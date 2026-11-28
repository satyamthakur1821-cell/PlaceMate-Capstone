import mongoose from 'mongoose';

const driveSchema = new mongoose.Schema(
  {
    companyName: { type: String, required: true, trim: true },
    role: { type: String, required: true, trim: true },
    package: { type: Number, required: true, min: 0 },
    minCgpa: { type: Number, required: true, min: 0, max: 10 },
    allowedBranches: {
      type: [{ type: String, trim: true }],
      validate: {
        validator: (value) => Array.isArray(value) && value.length > 0,
        message: 'At least one allowed branch is required',
      },
    },
    maxBacklogs: { type: Number, required: true, min: 0 },
    lastDate: { type: Date, required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

const Drive = mongoose.model('Drive', driveSchema);
export default Drive;
