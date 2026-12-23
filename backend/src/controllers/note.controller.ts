import type { Request, Response } from "express";
import { ApiError } from "../utils/ApiError.js";
import { createNote, deleteNote, getNote, listNotes, updateNote } from "../services/note.service.js";
import { validateTags, validateText } from "../middleware/validate.middleware.js";
const userId = (req: Request): string => req.auth!.userId;
const bool = (value: unknown, field: string): boolean | undefined => {
 if (value === undefined) return undefined;
 if (typeof value !== "boolean") throw new ApiError(400, field + " must be a boolean.");
 return value;
};
export const list = async (req: Request, res: Response): Promise<void> => {
 const data = await listNotes(userId(req), {
  q: typeof req.query.q === "string" ? req.query.q : undefined,
  tag: typeof req.query.tag === "string" ? req.query.tag : undefined,
  page: typeof req.query.page === "string" ? req.query.page : undefined,
  limit: typeof req.query.limit === "string" ? req.query.limit : undefined,
  archived: typeof req.query.archived === "string" ? req.query.archived : undefined,
  sort: typeof req.query.sort === "string" ? req.query.sort : undefined
 });
 res.status(200).json({ success: true, data });
};
export const create = async (req: Request, res: Response): Promise<void> => {
 const title = validateText(req.body.title, "Title", 1, 120);
 const content = validateText(req.body.content, "Content", 1, 20000);
 const note = await createNote(userId(req), { title, content, tags: validateTags(req.body.tags) });
 res.status(201).json({ success: true, data: { note } });
};
export const get = async (req: Request, res: Response): Promise<void> => {
 const id = req.params.id;
 if (typeof id !== "string") throw new ApiError(400, "Invalid note ID");
 const note = await getNote(userId(req), id);
 res.status(200).json({ success: true, data: { note } });
};
export const update = async (req: Request, res: Response): Promise<void> => {
 const input: { title?: string; content?: string; tags?: string[]; pinned?: boolean; archived?: boolean } = {};
 if (req.body.title !== undefined) input.title = validateText(req.body.title, "Title", 1, 120);
 if (req.body.content !== undefined) input.content = validateText(req.body.content, "Content", 1, 20000);
 if (req.body.tags !== undefined) input.tags = validateTags(req.body.tags);
 const pinned = bool(req.body.pinned, "pinned"), archived = bool(req.body.archived, "archived");
 if (pinned !== undefined) input.pinned = pinned;
 if (archived !== undefined) input.archived = archived;
 const id = req.params.id;
 if (typeof id !== "string") throw new ApiError(400, "Invalid note ID");
 const note = await updateNote(userId(req), id, input);
 res.status(200).json({ success: true, data: { note } });
};
export const remove = async (req: Request, res: Response): Promise<void> => {
 const id = req.params.id;
 if (typeof id !== "string") throw new ApiError(400, "Invalid note ID");
 await deleteNote(userId(req), id);
 res.status(200).json({ success: true, message: "Note deleted successfully." });
};
