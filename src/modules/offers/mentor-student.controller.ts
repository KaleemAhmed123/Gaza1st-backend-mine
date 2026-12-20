import { asyncHandler, sendSuccess } from "../../shared/http";
import { objectIdSchema } from "../../shared/validation";
import { getMentorStudentDetails } from "./offer.service";

export const getMentorStudentDetailsHandler = asyncHandler(async (req, res) => {
  const studentId = objectIdSchema.parse(req.params.id);
  const result = await getMentorStudentDetails(req.authUser!.id, studentId);
  sendSuccess(res, result);
});
