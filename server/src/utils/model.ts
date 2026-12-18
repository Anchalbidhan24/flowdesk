import mongoose, {
  type InferSchemaType,
  type Model,
  type Schema,
} from "mongoose";

export function getModel<TSchema extends Schema>(
  name: string,
  schema: TSchema
): Model<InferSchemaType<TSchema>> {
  return (
    (mongoose.models[name] as Model<InferSchemaType<TSchema>> | undefined) ??
    (mongoose.model(name, schema) as unknown as Model<InferSchemaType<TSchema>>)
  );
}
