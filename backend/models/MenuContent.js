import mongoose from "mongoose";

const menuPageSchema = new mongoose.Schema(
  {
    imageUrl: { type: String, required: true }, // e.g. "/uploads/1234-abc.png"
    filename: { type: String, default: "" },    // e.g. "1234-abc.png" (for deletion)
    alt: { type: String, default: "Burgshake Menu Page" },
    tag: { type: String, default: "" },         // "Page 01"
    order: { type: Number, default: 0 },
  },
  { _id: true, timestamps: true }
);

const menuContentSchema = new mongoose.Schema(
  {
    pdfUrl: { type: String, default: "" },      // e.g. "/uploads/1234-menu.pdf"
    pdfFilename: { type: String, default: "" }, // for deletion
    pages: { type: [menuPageSchema], default: [] },
  },
  { timestamps: true }
);

menuContentSchema.statics.getOrCreate = async function () {
  let doc = await this.findOne();
  if (!doc) doc = await this.create({});
  return doc;
};

export default mongoose.model("MenuContent", menuContentSchema);