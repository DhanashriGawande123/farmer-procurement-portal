// Generic list/create/update/remove handlers so we don't repeat code per model.
module.exports = (Model, { populate = '', sort = '-createdAt', allowed = [], validate } = {}) => {
  const pick = (body) =>
    allowed.reduce((out, key) => {
      if (body[key] !== undefined) out[key] = body[key];
      return out;
    }, {});

  const withPopulate = (query) => (populate ? query.populate(populate) : query);

  return {
    list: async (req, res, next) => {
      try {
        const items = await withPopulate(Model.find(req.queryFilter || {})).sort(sort);
        res.json({ items });
      } catch (err) {
        next(err);
      }
    },

    create: async (req, res, next) => {
      try {
        const data = pick(req.body);
        const problem = validate && validate(data);
        if (problem) return res.status(400).json({ message: problem });

        const doc = await Model.create(data);
        const item = await withPopulate(Model.findById(doc._id));
        res.status(201).json({ item });
      } catch (err) {
        next(err);
      }
    },

    update: async (req, res, next) => {
      try {
        const data = pick(req.body);
        const problem = validate && validate(data);
        if (problem) return res.status(400).json({ message: problem });

        const item = await withPopulate(
          Model.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true })
        );
        if (!item) return res.status(404).json({ message: 'Not found' });
        res.json({ item });
      } catch (err) {
        next(err);
      }
    },

    remove: async (req, res, next) => {
      try {
        const item = await Model.findByIdAndDelete(req.params.id);
        if (!item) return res.status(404).json({ message: 'Not found' });
        res.json({ message: 'Deleted' });
      } catch (err) {
        next(err);
      }
    },
  };
};