import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import * as bookingService from '../services/bookingService.js';

export const quote = asyncHandler(async (req, res) => {
  const data = await bookingService.getRentalQuote(req.body);
  sendSuccess(res, data);
});

export const create = asyncHandler(async (req, res) => {
  const booking = await bookingService.createBooking(req.user, req.body);
  sendSuccess(res, { booking }, 'Booking request submitted', 201);
});

export const listMine = asyncHandler(async (req, res) => {
  const { items, pagination } = await bookingService.listCustomerBookings(req.user, req.query);
  sendSuccess(res, { bookings: items }, 'Bookings retrieved', 200, pagination);
});

export const listOwner = asyncHandler(async (req, res) => {
  const { items, pagination } = await bookingService.listOwnerBookings(req.user, req.query);
  sendSuccess(res, { bookings: items }, 'Owner bookings retrieved', 200, pagination);
});

export const getOne = asyncHandler(async (req, res) => {
  const booking = await bookingService.getBookingById(req.user, req.params.id);
  sendSuccess(res, { booking });
});

export const approve = asyncHandler(async (req, res) => {
  const booking = await bookingService.approveBooking(req.user, req.params.id);
  sendSuccess(res, { booking }, 'Booking approved');
});

export const reject = asyncHandler(async (req, res) => {
  const booking = await bookingService.rejectBooking(req.user, req.params.id, req.body);
  sendSuccess(res, { booking }, 'Booking rejected');
});

export const handover = asyncHandler(async (req, res) => {
  const booking = await bookingService.handoverBooking(req.user, req.params.id, req.body);
  sendSuccess(res, { booking }, 'Handover recorded');
});

export const completeReturn = asyncHandler(async (req, res) => {
  const booking = await bookingService.returnBooking(req.user, req.params.id, req.body);
  sendSuccess(res, { booking }, 'Return recorded and booking completed');
});

export const cancel = asyncHandler(async (req, res) => {
  const booking = await bookingService.cancelBooking(req.user, req.params.id, req.body);
  sendSuccess(res, { booking }, 'Booking cancelled');
});
