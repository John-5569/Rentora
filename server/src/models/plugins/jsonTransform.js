export const applyJsonTransform = (schema) => {
  schema.set('toJSON', {
    virtuals: true,
    flattenMaps: true,
    transform: (doc, ret) => {
      if (ret._id) {
        ret.id = String(ret._id);
        delete ret._id;
      }
      delete ret.__v;
      delete ret.score;
      return ret;
    }
  });
};
