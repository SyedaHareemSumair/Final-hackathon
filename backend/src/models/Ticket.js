import mongoose from 'mongoose'

const messageSchema = new mongoose.Schema(
  {
    sender: { type: String, enum: ['customer', 'agent'], required: true },
    senderName: { type: String, required: true },
    text: { type: String, required: true },
    time: { type: Date, default: Date.now },
  },
  { _id: false },
)

const ticketSchema = new mongoose.Schema(
  {
    ticketNumber: { type: String, required: true, unique: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    customerName: { type: String, required: true },
    agent: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    subject: { type: String, required: true },
    description: { type: String, required: true },
    category: { type: String, default: null },
    priority: { type: String, enum: ['Low', 'Medium', 'High', null], default: null },
    aiSuggestion: {
      category: String,
      priority: String,
      summary: String,
    },
    status: {
      type: String,
      enum: ['New', 'Assigned', 'In Progress', 'Resolved', 'Rejected'],
      default: 'New',
    },
    resolutionNote: { type: String, default: null },
    messages: [messageSchema],
  },
  { timestamps: true },
)

export default mongoose.model('Ticket', ticketSchema)
