const { randomUUID } = require("crypto");
const bcrypt = require("bcrypt");
const {
  CommonReadCall,
  CommonCreateCall,
  CommonUpdateCall,
  CommonDeleteCall,
  CommounMultipalUpdate,
  CommonSendEmail,
  CommonReadWithFilters,
  CommonReadDateFilters
} = require("./CommonController");

var Stayvriksha = require("../sqlStayvriksha");
var DemoStayvriksha = require("../sqlDevstayvriksha");

async function getHM_Customer(req, res, next) {
  try {
    // 🔹 Step 1: Determine which DB to use
    const origin = req.get("origin") || "";

    if (origin.split("//")[1] === "stayvriksha.in" || origin.split("//")[1] === "www.stayvriksha.in") {
      dbConnProd = Stayvriksha;
    } else {
      dbConnProd = DemoStayvriksha;
    }

    if (req.query.BranchCode === "" && req.query.Role === "Admin")
      return res.status(200).send({ success: true, Customers: [] });
    delete req.query.Role;

    req.body.filters = req.body.filters || {};

    // Helper to normalize single/array values
    const normalizeToArray = (value) => {
      return Array.isArray(value) ? value : [value];
    };

    if (req.query.BranchCode)
      req.body.filters.BranchCode = normalizeToArray(
        req.query.BranchCode.split(","),
      );

    if (req.query.CustomerName)
      req.body.filters.CustomerName = normalizeToArray(req.query.CustomerName);

    if (req.query.BookingID)
      req.body.filters.BookingID = normalizeToArray(req.query.BookingID);

     if (req.query.BedType)
      req.body.filters.BedType = normalizeToArray(req.query.BedType);

    if (req.query.Status)
      req.body.filters.Status = normalizeToArray(req.query.Status);

    if (req.query.RoomNo)
      req.body.filters.RoomNo = normalizeToArray(req.query.RoomNo);

    if (req.query.BranchName)
      req.body.filters.BranchName = normalizeToArray(req.query.BranchName);

     if (req.query.PaymentType)
      req.body.filters.PaymentType = normalizeToArray(req.query.PaymentType);

    if (req.query.MemberID)
      req.body.filters.MemberID = normalizeToArray(
        req.query.MemberID.split(","),
      );

    if (req.query.BookingStartDate && req.query.BookingEndDate) {
      req.body.filters.BookingDate = [req.query.BookingStartDate, req.query.BookingEndDate];

    }
  if (req.query.StartDate && req.query.EndDate) {
            req.body.filters.StartDate = [req.query.StartDate, req.query.EndDate]
            req.body.filters.EndDate = [req.query.StartDate, req.query.EndDate]
        }
    if ((!req.query.BookingID || req.query.flag==='true')) {
      let query = `
        SELECT
          C.BookingID,
          C.CustomerName,
          C.Gender,
          C.STDCode,
          C.MobileNo,
          C.CustomerEmail,
          C.OTP,
          C.TimeDate,
          B.StartDate,
          B.EndDate,
          B.Status,
          B.BranchCode,
          B.BedType,
          B.RoomNo,
          B.BookingDate,
          B.PaymentType,
          B.PropertyType,
          B.MemberID,
          B.UserID,
          B.CouponCode,
          B.RentPrice   
        FROM HM_Customer C
        LEFT JOIN HM_Booking B
          ON C.BookingID = B.BookingID
      `;

      const whereClauses = [];

      if (req.body.filters.BranchCode) {
        const list = req.body.filters.BranchCode.map((v) => `'${v}'`).join(",");
        whereClauses.push(`B.BranchCode IN (${list})`);
      }

      if (req.body.filters.CustomerName) {
        const list = req.body.filters.CustomerName.map((v) => `'${v}'`).join(
          ",",
        );
        whereClauses.push(`C.CustomerName IN (${list})`);
      }

      if (req.body.filters.BookingID) {
        const list = req.body.filters.BookingID.map((v) => `'${v}'`).join(",");
        whereClauses.push(`B.BookingID IN (${list})`);
      }

      if (req.body.filters.Status) {
        const list = req.body.filters.Status.map((v) => `'${v}'`).join(",");
        whereClauses.push(`B.Status IN (${list})`);
      }
       if (req.body.filters.BedType) {
        const list = req.body.filters.BedType.map((v) => `'${v}'`).join(",");
        whereClauses.push(`B.BedType IN (${list})`);
      }

      if (req.body.filters.RoomNo) {
        const list = req.body.filters.RoomNo.map((v) => `'${v}'`).join(",");
        whereClauses.push(`B.RoomNo IN (${list})`);
      }

      if (req.body.filters.BranchName) {
        const list = req.body.filters.BranchName.map((v) => `'${v}'`).join(",");
        whereClauses.push(`B.BranchName IN (${list})`);
      }

       if (req.body.filters.PaymentType) {
        const list = req.body.filters.PaymentType.map((v) => `'${v}'`).join(",");
        whereClauses.push(`B.PaymentType IN (${list})`);
      }

      if (req.body.filters.MemberID) {
        const conditions = req.body.filters.MemberID.map((id) => {
          if (id.includes("_")) {
            return `B.MemberID = '${id}'`;
          } else {
            return `B.MemberID LIKE '${id}'`;
          }
        });
        whereClauses.push(`(${conditions.join(" OR ")})`);
      }
if (req.body.filters.StartDate) {
    const [start, end] = req.body.filters.StartDate;

    whereClauses.push(
        `(B.StartDate >= '${start}' AND B.StartDate <= '${end}')`
    );
}

if (req.body.filters.EndDate) {
    const [start, end] = req.body.filters.EndDate;

    whereClauses.push(
        `(B.EndDate >= '${start}' AND B.EndDate <= '${end}')`
    );
}

if (req.body.filters.BookingDate) {
    const [start, end] = req.body.filters.BookingDate;

    whereClauses.push(
        `(B.BookingDate >= '${start}' AND B.BookingDate <= '${end}')`
    );
}


      if (whereClauses.length > 0) {
        query += ` WHERE ` + whereClauses.join(" AND ");
      }

      query += ` ORDER BY C.CustomerName ASC`;

      const customers = await executeQuery(query, dbConnProd);

      return res.send({
        success: true,
        Customers: customers,
      });
    }

    

    req.body.filters = {};
    req.body.tableName = "HM_Customer";

    if (req.query.BookingID) req.body.filters.BookingID = req.query.BookingID;

    if (req.query.UserID) req.body.filters.UserID = req.query.UserID;

    const customers = await CommonReadWithFilters(req, res, next);

    if (!customers || customers.length === 0) {
      return res.status(404).send({
        success: false,
        message: "No customers found",
      });
    }
    
    req.body.filters = {};
    req.body.tableName = "HM_Booking";

      req.body.selectedFields = ["MemberID"];

    if (req.query.BookingID) req.body.filters.BookingID = req.query.BookingID;


    const Booking = await CommonReadWithFilters(req, res, next);

    // 🔹 OTP validation
    if (req.query.OTP) {
      const user = customers[0];

      if (!user.OTP) {
        return res
          .status(400)
          .send({ success: false, message: "OTP not generated" });
      }

      const isValid = await bcrypt.compare(req.query.OTP, user.OTP);

      if (!isValid) {
        return res
          .status(400)
          .send({ success: false, message: "Incorrect OTP" });
      }

      const diff = (new Date() - new Date(user.TimeDate)) / 60000;

      if (diff > 10) {
        return res.status(400).send({ success: false, message: "OTP expired" });
      }
    }

    // 🔹 CRITICAL CHANGE: Avoid full table scans. Default queries to empty state.
    let documentsQuery = "SELECT * FROM HM_CustomerDocument WHERE 1=0";
    let bookingsQuery = "SELECT * FROM HM_Booking WHERE 1=0";
    let paymentsQuery = "SELECT * FROM HM_Payment WHERE 1=0";
    let facilityQuery = "SELECT * FROM HM_BookingFacilityItems WHERE 1=0";
    let membersQuery = "SELECT * FROM HM_Members WHERE 1=0";

    // 🔹 Extract Booking IDs safely
    const bookingIDs = customers
      .map((c) => c.BookingID)
      .filter(Boolean);

    if (bookingIDs.length > 0) {
      const bookingInClause = bookingIDs.map(id => `'${id}'`).join(",");
      bookingsQuery = `SELECT * FROM HM_Booking WHERE BookingID IN (${bookingInClause})`;
      paymentsQuery = `SELECT * FROM HM_Payment WHERE BookingID IN (${bookingInClause})`;
      facilityQuery = `SELECT * FROM HM_BookingFacilityItems WHERE BookingID IN (${bookingInClause})`;
    }

    // let ids = [];
    // if (req.query.MemberID) {
    //   ids = req.query.MemberID.split(",")
    //     .map((id) => id.trim())
    //     .filter(Boolean);
    // } else {
    //   ids = customers.map((c) => c.MemberID).filter((id) => id);
    // }

   

      //   const ids = Booking[0]
      // .map((c) => c.MemberID)
      // .filter(Boolean)
      // .map((id) => String(id).trim());

      const ids = Booking[0]?.MemberID
    ? Booking[0].MemberID
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean)
    : [];


    let memberCondition = "";
    if (ids.length > 0) {
      const conditions = ids.map((id) => {
        if (id.includes("_")) {
          return `TRIM(MemberID) = '${id}'`;
        } else {
          return `TRIM(MemberID) LIKE '${id}'`;
        }
      });
      memberCondition = conditions.join(" OR ");
    }

    if (memberCondition) {
      documentsQuery = `SELECT * FROM HM_CustomerDocument WHERE (${memberCondition})`;
      membersQuery = `SELECT * FROM HM_Members WHERE (${memberCondition})`;
    }

    const [documents, bookings, payments, facility, members] =
      await Promise.all([
        executeQuery(documentsQuery, dbConnProd),
        executeQuery(bookingsQuery, dbConnProd),
        executeQuery(paymentsQuery, dbConnProd),
        executeQuery(facilityQuery, dbConnProd),
        executeQuery(membersQuery, dbConnProd),
      ]);

    // 🔹 Convert file buffer
    documents.forEach((doc) => {
      if (doc.File && Buffer.isBuffer(doc.File)) {
        doc.File = doc.File.toString("base64");
      }
    });

    // 🔹 OPTIMIZATION STEP: Group array results into Map objects ($O(N)$ lookup speed instead of $O(N^2)$)
    const bookingsMap = new Map();
    bookings.forEach(b => {
      if (!bookingsMap.has(b.BookingID)) bookingsMap.set(b.BookingID, []);
      bookingsMap.get(b.BookingID).push(b);
    });

    const paymentsMap = new Map();
    payments.forEach(p => {
      if (!paymentsMap.has(p.BookingID)) paymentsMap.set(p.BookingID, []);
      paymentsMap.get(p.BookingID).push(p);
    });

    const facilityMap = new Map();
    facility.forEach(f => {
      if (!facilityMap.has(f.BookingID)) facilityMap.set(f.BookingID, []);
      facilityMap.get(f.BookingID).push(f);
    });

    // 🔹 Merge data instantly using Map.get()
    const mergedData = customers.map((cust) => ({
      ...cust,
      Documents: documents,
      Members: members,
      Bookings: bookingsMap.get(cust.BookingID) || [],
      Payments: paymentsMap.get(cust.BookingID) || [],
      FacilityItems: facilityMap.get(cust.BookingID) || [],
    }));

    return res.send({
      success: true,
      Customers:
        (req.query.BookingID || req.query.UserID) && mergedData.length === 1
          ? mergedData[0]
          : mergedData,
    });
  } catch (error) {
    return res.status(500).send({
      success: false,
      message: "Technical error",
      error: error.message,
    });
  }
}

async function executeQuery(query, dbConnProd, queryParams = []) {
  return new Promise((resolve, reject) => {
    dbConnProd.getConnection((err, connection) => {
      if (err) {
        return reject({
          message: "Connection error, please contact the administrator",
          error: err.message,
        });
      }

      connection.query(query, queryParams, (err, results) => {
        connection.release();

        if (err) {
          return reject({
            message: "Technical error, please contact the administrator",
            error: err.message,
          });
        }

        resolve(results);
      });
    });
  });
}

async function postHM_Customer(req, res, next) {
  try {
    let customerList = req.body.data;
    const pdfAttachment = req.body.pdfAttachment;
    const propertyName = req.body.data[0].Area || "";
    const propertyMobileNo = `${req.body.data[0].PropertySTD || ""} ${req.body.data[0].PropertyMobileNo || ""}`;
    const propertyEmail = req.body.data[0].PropertyEmail
    const sLoginName = req.body.data[0].LoginName || "";
    const sVendorEmail = req.body.data[0].VendorEmail || "";


    const memberID = req.body.data?.[0]?.Booking?.[0]?.MemberID || "";
    delete req.body.data[0].Area;
    delete req.body.data[0].PropertySTD;
    delete req.body.data[0].PropertyMobileNo;
    delete req.body.data[0].PropertyEmail;
    delete req.body.data[0].LoginName;
    delete req.body.data[0].VendorEmail;


    req.body.tableName = "HM_Customer";

    if (!Array.isArray(customerList) || customerList.length === 0)
      throw new Error("No customer data provided.");

    var BookingData = customerList[0]?.Booking;

    if (BookingData && BookingData.length > 0) {
      var CouponCode = BookingData[0]?.CouponCode;
      if (CouponCode) {
        var UserID = BookingData[0]?.UserID;

        // Read coupon details
        req.body.tableName = "HM_Coupon";
        req.body.filters = { CouponCode: CouponCode };
        const couponData = await CommonReadCall(req, res, next);

        if (!couponData || couponData.length === 0)
          throw new Error("Invalid Coupon Code.");

        // Read past booking data
        req.body.tableName = "HM_Booking";
        req.body.filters = { UserID: UserID, CouponCode: CouponCode };
        const HM_BookingData = await CommonReadCall(req, res, next);

        let totalCouponCount = 0;

        if (HM_BookingData && HM_BookingData.length > 0) {
          totalCouponCount = HM_BookingData.reduce((sum, item) => {
            return sum + (parseFloat(item.CouponCount) || 0);
          }, 0);
        }

        // Check limit
        if (totalCouponCount >= parseFloat(couponData[0].PerUserLimit))
          throw new Error("Coupon Code usage limit exceeded.");

        // Add CouponCount to NEW Booking Data (Correct place!)
        customerList = customerList.map((a) => ({
          ...a,
          Booking: (a.Booking || []).map((b) => ({
            ...b,
            CouponCount: b.CouponCode && b.CouponCode.trim() !== "" ? "1" : "0",
          })),
        }));
      }
    }

    // ================= FETCH EXISTING BOOKINGS =================
    req.body.tableName = "HM_Booking";
    req.body.filters = {}
    const existingBookings = await CommonReadCall(req, res, next) || [];

    // Generate Financial Year
    const today = new Date();
    let currentYear = today.getFullYear();
    let nextYear = currentYear + 1;

    if (today.getMonth() <= 2) {
      currentYear -= 1;
      nextYear -= 1;
    }

    const financialYear = `${currentYear}/${nextYear.toString().slice(-2)}`;

    const customerPayload = [];
    const documentPayload = [];
    const bookingPayload = [];
    const bookingFacility = [];
    const paymentDetails = [];
    const createdBookings = [];

    for (const cust of customerList) {
      const documents = cust?.Documents || [];
      const bookings = cust?.Booking || [];
      const facility = cust?.FacilityItems || [];
      const payment = cust?.PaymentDetails || [];

      // Remove association keys
      delete cust?.Documents;
      delete cust?.Booking;
      delete cust?.FacilityItems;
      delete cust?.PaymentDetails;

      for (const book of bookings) {
        const branchCode = book.BranchCode || "BLR01";

        // filter existing bookings by FY + branch
        const fyBranchBookings = existingBookings.filter((bk) =>
          bk.BookingID?.startsWith(`${branchCode}_${financialYear}-`),
        );

        // next sequence number
        let nextNumber = "001";
        if (fyBranchBookings.length > 0) {
          const lastNumbers = fyBranchBookings.map((bk) => {
            const match = bk.BookingID.match(/-(\d+)$/);
            return match ? parseInt(match[1], 10) : 0;
          });
          const lastSeq = Math.max(...lastNumbers);
          nextNumber = String(lastSeq + 1).padStart(3, "0");
        }

        // final booking id
        const BookingID = `${branchCode}_${financialYear}-${nextNumber}`;

        createdBookings.push({ BookingID });
        customerPayload.push({
          ...cust,
          BookingID,
        });

        // ================= DOCUMENTS =================
        documents.forEach((doc) => {
          documentPayload.push({
            DocumentID: randomUUID(),
            DocumentType: (doc.DocumentType || "").toLowerCase(),
            File: doc.File,
            FileName: doc.FileName,
            FileType: doc.FileType,
            BookingID,
          });
        });

        // add to booking payload
        bookingPayload.push({
          ...book,
          BookingID,
        });

        // add facility items assigned to this booking only
        facility
          .filter((f) => f.RefBooking === book.RefTempID)
          .forEach((f) => {
            bookingFacility.push({
              ...f,
              FacilityID: randomUUID(),
              BookingID,
            });
          });

        // add payment items assigned to this booking
        payment
          .filter((p) => p.RefBooking === book.RefTempID)
          .forEach((p) => {
            paymentDetails.push({
              ...p,
              PaymentID: randomUUID(),
              BookingID,
            });
          });
        // add newly assigned booking to existing list for next iteration
        existingBookings.push({ BookingID });
      }
    }

    // req.body.filters = {
    //   BranchCode: bookingPayload?.[0]?.BranchCode || "",
    //   ACType:
    //     bookingPayload?.[0]?.BedType.split("-").slice(1).join("-").trim() || "",
    //   Name: bookingPayload?.[0]?.BedType.split("-")[0].trim() || "",
    // };
    // req.body.tableName = "HM_BedType";
    // const bedTypeResult = await CommonReadWithFilters(req, res, next);
    // const BedType = Array.isArray(bedTypeResult)
    //   ? bedTypeResult[0]
    //   : bedTypeResult;
    // const noOfPerson = Number(BedType?.NoOfPerson) || 0;
    // const maxBeds = Number(BedType?.MaxBeds) || 0;

    // const propertyType = bookingPayload?.[0]?.PropertyType || "";
    // const totalCapacity = ["Hostel", "PG"].includes(propertyType)
    //   ? noOfPerson * maxBeds
    //   : maxBeds;

    // // Read booking table
    // req.body.filters = {
    //   BranchCode: bookingPayload?.[0]?.BranchCode || "",
    //   BedType: bookingPayload?.[0]?.BedType || "",
    //   Status: ["New", "Assigned", "Confirmed"],
    // };
    // req.body.tableName = "HM_Booking";
    // const HM_Booking = (await CommonReadWithFilters(req, res, next)) || [];
    // // Condition
    // if (HM_Booking.length >= totalCapacity) {
    //   return res
    //     .status(400)
    //     .json({ success: false, message: "All rooms at this property are fully booked." });
    // }

    // else continue booking...

    req.body.tableName = "HM_Customer";
    req.body.data = customerPayload;
    await CommonCreateCall(req, res, next);

    if (documentPayload.length > 0) {
      req.body.tableName = "HM_CustomerDocument";
      req.body.data = documentPayload;
      await CommonCreateCall(req, res, next);
    }

    if (bookingPayload.length > 0) {
      req.body.tableName = "HM_Booking";
      req.body.data = bookingPayload;
      await CommonCreateCall(req, res, next);
    }

    if (bookingFacility.length > 0) {
      req.body.tableName = "HM_BookingFacilityItems";
      req.body.data = bookingFacility;
      await CommonCreateCall(req, res, next);
    }

    if (paymentDetails.length > 0) {
      // Filter records where PaymentType !== "PayOnCheckIn"
      const validPayments = paymentDetails.filter(
        (item) => item.PaymentType !== "PayOnCheckIn",
      );

      if (validPayments.length > 0) {
        req.body.tableName = "HM_Payment";
        req.body.data = validPayments;
        await CommonCreateCall(req, res, next);
      }
    }
        req.body.tableName = "HM_BookingHistory";
        req.body.data={
        ID:randomUUID(),
        BookingID: bookingPayload[0].BookingID || "",
        name: sLoginName || "",
        Date: new Date().toISOString(),
        Comment: "Booking created",
        Status: bookingPayload[0].Status || "",
       }
      await CommonCreateCall(req, res, next);

    for (let i = 0; i < bookingPayload.length; i++) {
      const data = bookingPayload[i];
      const customer = customerList[i];

      req.body = {
        UserName: customer.CustomerName,
        Salutation: customer.Salutation,
        BookingID: data.BookingID,
        toEmailID: customer.CustomerEmail || "",
        BedType: data.BedType,
        RentPrice: formatAmount(data.RentPrice),
        BookingDate: formatDate(data.BookingDate),
        StartDate: formatDate(data.StartDate),
        EndDate: formatDate(data.EndDate),
        Guests: data.NoOfPersons || "1",
        MemberID: data.MemberID || "",
        PropertyName: propertyName || "",
        PropertyMobileNo: propertyMobileNo || "",
        PropertyEmail: propertyEmail || "",
        PropertyType: data.PropertyType,
        Currency: data.Currency,
        VendorEmail:sVendorEmail
      };

      await BookingSubmitEmail(req, res, next, pdfAttachment);
    }

    res.send({
      success: true,
      message: `Successfully created ${customerPayload.length} record(s).`,
      BookingDetails: createdBookings,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message:
        error.message || "Technical error, please contact administrator.",
      error: error.message,
    });
  }
}

function formatAmount(amount) {
  if (!amount) return "0.00";

  return Number(amount).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDate(dateString) {
  const date = new Date(dateString);
  if (isNaN(date)) return ""; // return empty if invalid date

  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();

  return `${day}/${month}/${year}`;
}

async function getavailableRooms(req, res, next) {
  try {
    // Read Bed Type


    req.body.filters = {
      BranchCode: req.query.BranchCode || "",
      ACType: req.query.ACType || "",
      Name: req.query.Name || "",
    };

    req.body.tableName = "HM_BedType";

    const bedTypeResult = await CommonReadWithFilters(req, res, next);

    const BedType = Array.isArray(bedTypeResult)
      ? bedTypeResult[0]
      : bedTypeResult;

    const noOfPerson = Number(BedType?.NoOfPerson) || 0;
    const maxBeds = Number(BedType?.MaxBeds) || 0;

    // Property type
    const propertyType = req.query.PropertyType || "";

    const totalCapacity = ["Hostel", "PG"].includes(propertyType)
      ? noOfPerson * maxBeds
      : maxBeds;

    // Read booking table
    req.body.filters = {
      BranchCode: req.query.BranchCode || "",
      Bedtype: `${req.query.Name} - ${req.query.ACType}` || "",
      Status: ["New", "Assigned", "Confirmed"],
    };

    req.body.tableName = "HM_Booking";

    const HM_Booking =
      (await CommonReadWithFilters(req, res, next)) || [];

    // Check capacity
    if (HM_Booking.length >= totalCapacity) {
      return res.status(400).json({
        success: false,
        message: `All ${req.query.Name} - ${req.query.ACType} rooms are currently fully booked.`,
      });
    }

    return res.status(200).json({
      success: true,
      available: true,
      totalCapacity,
      bookedCount: HM_Booking.length,
      availableCount: totalCapacity - HM_Booking.length,
    });

  } catch (error) {
    console.error("Error in getavailableRooms:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong.",
      error: error.message,
    });
  }
}

async function getConfirmavailableRooms(req, res, next) {
    try {

        // --------------------------------------------------
        // 1. Request Parameters
        // --------------------------------------------------
        const requestedStartDate = req.query.StartDate || "";
        const requestedEndDate = req.query.EndDate || "";

        const branchCode = req.query.BranchCode || "";
        const bedTypeName = req.query.Name || "";
        const acType = req.query.ACType || "";
        const propertyType = req.query.PropertyType || "";

        const bedType = `${bedTypeName} - ${acType}`;


        // --------------------------------------------------
        // 2. Read Bed Type
        // --------------------------------------------------
        req.body.filters = {
            BranchCode: branchCode,
            ACType: acType,
            Name: bedTypeName,
        };

        req.body.tableName = "HM_BedType";

        const bedTypeResult =
            await CommonReadWithFilters(req, res, next);

        const BedType = Array.isArray(bedTypeResult)
            ? bedTypeResult[0]
            : bedTypeResult;

        const noOfPerson = Number(BedType?.NoOfPerson) || 0;
        const maxBeds = Number(BedType?.MaxBeds) || 0;


        // --------------------------------------------------
        // 3. Read Rooms
        // --------------------------------------------------
        req.body.filters = {
            BranchCode: branchCode,
            BedTypeName: `${bedTypeName} - ${acType}`
        };

        req.body.tableName = "HM_Rooms";
        req.body.filters.Status="Active"

        const HM_Rooms =
            (await CommonReadWithFilters(req, res, next)) || [];


        // --------------------------------------------------
        // 4. Read Bookings
        // --------------------------------------------------
        req.body.filters = {
            BranchCode: branchCode,
            BedType: bedType,
            Status: req.query.Status
                ? req.query.Status.split(",")
                : [],
        };

        req.body.tableName = "HM_Booking";

        const HM_Booking =
            (await CommonReadWithFilters(req, res, next)) || [];


        // --------------------------------------------------
        // 5. Requested Date Range
        // --------------------------------------------------
        const requestStart = requestedStartDate
            ? new Date(requestedStartDate)
            : null;

        const requestEnd = requestedEndDate
            ? new Date(requestedEndDate)
            : null;


        // --------------------------------------------------
        // 6. Check Date Overlap
        // --------------------------------------------------
        const isBookingActive = (booking) => {

            if (!booking.StartDate || !booking.EndDate) {
                return false;
            }

            // If no requested dates are supplied,
            // consider all bookings
            if (!requestStart && !requestEnd) {
                return true;
            }

            const bookingStart = new Date(booking.StartDate);
            const bookingEnd = new Date(booking.EndDate);


            // ----------------------------------------------
            // StartDate + EndDate
            // ----------------------------------------------
            if (requestStart && requestEnd) {
                return (
                    bookingStart <= requestEnd &&
                    bookingEnd >= requestStart
                );
            }


            // ----------------------------------------------
            // Only StartDate
            // ----------------------------------------------
            if (requestStart) {
                return bookingEnd >= requestStart;
            }


            // ----------------------------------------------
            // Only EndDate
            // ----------------------------------------------
            if (requestEnd) {
                return bookingStart <= requestEnd;
            }

            return true;
        };


        // --------------------------------------------------
        // 7. Room Wise Availability
        // --------------------------------------------------
        const roomDetails = HM_Rooms.map((room) => {

            // ----------------------------------------------
            // Room Number
            // ----------------------------------------------
            const roomNo = room.RoomNo;


            // ----------------------------------------------
            // Room Capacity
            // ----------------------------------------------
            let roomCapacity;

            if (
                propertyType === "PG" ||
                propertyType === "Hostel"
            ) {

                // PG / Hostel
                // Capacity based on NoOfPerson
                roomCapacity = Number(noOfPerson) || 0;

            } else {

                // Hotel
                // Entire room is occupied by one booking
                roomCapacity = 1;

            } 

            // ----------------------------------------------
            // Find bookings for THIS ROOM
            // ----------------------------------------------
            const roomBookings = HM_Booking.filter((booking) => {

                const bookingRoomNo = booking.RoomNo;

                // Booking belongs to another room
                if (
                    String(bookingRoomNo) !==
                    String(roomNo)
                ) {
                    return false;
                }

                // Check date overlap
                return isBookingActive(booking);
            });


            // ----------------------------------------------
            // Booked / Available Capacity
            // ----------------------------------------------
            let bookedCount;
            let availableCount;


          
            if (propertyType === "PG" || propertyType === "Hostel") {

            
                bookedCount =
                    roomBookings.length;

                availableCount = Math.max(
                    roomCapacity - bookedCount,
                    0
                );

            } else {

               bookedCount =
                    roomBookings.length > 0
                        ? 1
                        : 0;

                availableCount =
                    bookedCount === 1
                        ? 0
                        : 1;
            }


            // ----------------------------------------------
            // Room Status
            // ----------------------------------------------
            let roomStatus = "Available";


            if (availableCount === 0) {

                roomStatus = "Fully Booked";

            } else if (bookedCount > 0) {

                roomStatus = "Partially Available";
            }


            // ----------------------------------------------
            // Return Room Details
            // ----------------------------------------------
            return {

                RoomNo: roomNo,

                BranchCode: room.BranchCode,

                BedType: room.BedType,

                ACType: room.ACType,

                capacity: roomCapacity,

                bookedCount: bookedCount,

                availableCount: availableCount,

                roomStatus: roomStatus,

                // Uncomment if you want booking details
                // bookings: roomBookings,
            };
        });


        // --------------------------------------------------
        // 8. Overall Capacity
        // --------------------------------------------------
        const totalCapacity = roomDetails.reduce(
            (total, room) =>
                total + room.capacity,
            0
        );


        // --------------------------------------------------
        // 9. Overall Booked Count
        // --------------------------------------------------
        const totalBooked = roomDetails.reduce(
            (total, room) =>
                total + room.bookedCount,
            0
        );


        // --------------------------------------------------
        // 10. Overall Available Count
        // --------------------------------------------------
        const totalAvailable = roomDetails.reduce(
            (total, room) =>
                total + room.availableCount,
            0
        );


        // --------------------------------------------------
        // 11. Overall Status
        // --------------------------------------------------
        let roomStatus = "Available";


        if (totalAvailable === 0) {

            roomStatus = "Fully Booked";

        } else if (totalBooked > 0) {

            roomStatus = "Partially Available";
        }


        // --------------------------------------------------
        // 12. Response
        // --------------------------------------------------
        return res.status(200).json({

            success: true,

            available: totalAvailable > 0,

            BranchCode: branchCode,

            BedType: bedType,

            ACType: acType,

            PropertyType: propertyType,

            StartDate:
                requestedStartDate || null,

            EndDate:
                requestedEndDate || null,

            totalRooms:
                roomDetails.length,

            totalCapacity:
                totalCapacity,

            bookedCount:
                totalBooked,

            availableCount:
                totalAvailable,

            roomStatus:
                roomStatus,

            rooms:
                roomDetails,
        });


    } catch (error) {

        // --------------------------------------------------
        // Error Response
        // --------------------------------------------------
        return res.status(500).json({

            success: false,

            message:
                "Something went wrong.",

            error:
                error.message,
        });
    }
}


async function BookingSubmitEmail(req, res, next, pdfAttachment) {
  try {
    req.body.tableName = "EmailContent";
    req.body.filters = { Type: "BookingSubmit" };

    var emailContentData = await CommonReadCall(req, res, next);
    if (!emailContentData || emailContentData.length === 0) {
      return res
        .status(404)
        .send({ success: false, message: "Email content not found" });
    }

    var emailContent = emailContentData[0];

    const from = emailContent.FormEmailId;
    const fromName = emailContent.FormName;

    const to = [req.body.toEmailID];
    const toName = req.body.UserName;
    let subject = emailContent.Subject;

    subject = subject
      .replaceAll("<PropertyName>", req.body.PropertyName || "")
      .replaceAll("<PropertyType>", req.body.PropertyType || "");


    const encodedCustomerID = Buffer.from(String(req.body.BookingID)).toString("base64");
    const encodedMemberID = Buffer.from(String(req.body.MemberID)).toString("base64");

    let attachments = [];

    if (pdfAttachment && pdfAttachment.content) {
      attachments.push({
        filename: pdfAttachment.fileName || "BookingVoucher.pdf",
        content: Buffer.from(pdfAttachment.content, "base64"),
        contentType: pdfAttachment.mimeType || "application/pdf",
      });
    }

    let propertyMobileNo = req.body.PropertyMobileNo || "";

    // Ensure replacements are applied
    let body = `<p>Dear ${req.body.UserName},</p>
                    <p>${emailContent.Body}</p>`;

    body = body
      .replaceAll("<BookingID>", req.body.BookingID)
      .replaceAll("<CustomerName>", req.body.UserName)
      .replaceAll("<Salutation>", req.body.Salutation)
      .replaceAll("<BookingDate>", req.body.BookingDate)
      .replaceAll("<StartDate>", req.body.StartDate)
      .replaceAll("<EndDate>", req.body.EndDate)
      .replaceAll("<RentPrice>", req.body.RentPrice)
      .replaceAll("<BedType>", req.body.BedType)
      .replaceAll("<Guests>", req.body.Guests)
      .replaceAll("<Currency>", req.body.Currency)
      .replaceAll("<MemberID>", req.body.MemberID)
      .replaceAll("<PropertyName>", req.body.PropertyName || "")
      .replaceAll("<PropertyType>", req.body.PropertyType || "")
      .replaceAll("<PropertyMobileNo>", propertyMobileNo || "")
      .replaceAll("<PropertyEmail>", req.body.PropertyEmail || "")
      .replaceAll("<EncodedMemberID>", encodedMemberID)
      .replaceAll("<EncodedCustomerID>", encodedCustomerID);

    const CC = [req.body.VendorEmail];
    const replyTo = emailContent.ReplyToEmailId;

    await CommonSendEmail(req, from, fromName, to, toName, subject, body, CC, replyTo, attachments);
  } catch (error) {
    return res.status(500).send({ success: false, message: "Internal server error" });
  }
}

async function putHM_Customer(req, res, next) {
  try {
    const payload = req.body.data?.[0];
    const filters = req.body.filters;
    const pdfAttachment = req.body.data?.[0].pdfAttachment || "";
    const propertyName = req.body.data[0].Area || "";
    const sMessage = req.body.data[0].Message || "";
    const sVendorEmail = req.body.data[0].VendorEmail || "";


    const propertyMobileNo = `${req.body.data[0].PropertySTD || ""} ${req.body.data[0].PropertyMobileNo || ""}` || "";
    const propertyEmail = req.body.data[0].PropertyEmail || "";
    const propertyType = req.body.data[0].PropertyType || "";
    const memberID = req.body.data?.[0]?.Booking?.[0]?.MemberID || "";
    const LoginName = req.body.data[0].LoginName || "";
    delete req.body.data[0].Area;
    delete req.body.data[0].Message;
    delete req.body.data[0].PropertySTD;
    delete req.body.data[0].PropertyMobileNo;
    delete req.body.data[0].PropertyEmail;
    delete req.body.data[0].LoginName;
    delete req.body.data[0].VendorEmail;



    if (!payload) {
      return res.status(400).send({
        success: false,
        message: "Invalid payload",
      });
    }

    let cancelledBookings = [];
    let completedBookings = [];

    // 1️⃣ Update HM_Customer  (Always updates because customer data is required)
    if (payload.CustomerName && payload.UserID) {
      req.body.tableName = "HM_Customer";
      req.body.data = {
        Salutation: payload.Salutation,
        CustomerName: payload.CustomerName,
        UserID: payload.UserID,
        STDCode: payload.STDCode,
        MobileNo: payload.MobileNo,
        Gender: payload.Gender,
        DateOfBirth: payload.DateOfBirth,
        CustomerEmail: payload.CustomerEmail,
        Country: payload.Country,
        State: payload.State,
        City: payload.City,
        PermanentAddress: payload.PermanentAddress,
      };
      req.body.filters = filters;
      await CommonUpdateCall(req, res, next);
    }
    delete req.body.filters;
    // 2️⃣ Update HM_Booking  (Only when Booking exists)
    if (payload.Booking && payload.Booking.length > 0) {
      req.body.tableName = "HM_Booking";

      req.body.data = payload.Booking.map((booking) => {
        if (booking.Status === "Cancelled")
          cancelledBookings.push({ ...booking });
        if (booking.Status === "Completed")
          completedBookings.push({ ...booking });

        const dbBooking = { ...booking };
        delete dbBooking.CustomerEmail;

        return {
          data: dbBooking,
          filters: filters,
        };
      });

      await CommounMultipalUpdate(req, res, next);
    }

    // 3️⃣ Update or Create HM_CustomerDocument
    if (payload.Documents && payload.Documents.length > 0) {
      for (const doc of payload.Documents) {
        if (doc.DocumentID) {
          // ------- UPDATE -------
          req.body.tableName = "HM_CustomerDocument";
          req.body.data = [
            {
              data: doc,
              filters: { DocumentID: doc.DocumentID },
            },
          ];
          await CommounMultipalUpdate(req, res, next);
        } else {
          // ------- CREATE -------
          req.body.tableName = "HM_CustomerDocument";
          doc.DocumentID = randomUUID();
          req.body.data = doc;
          await CommonCreateCall(req, res, next);
        }
      }
    }

    // 4️⃣ MEMBERS (CREATE + UPDATE)
    if (payload.Members && payload.Members.length > 0) {
      const currentBookingID = payload.Booking?.[0]?.BookingID || "";

      req.body.tableName = "HM_Members";
      req.body.filters = { BookingID: currentBookingID };
      const existingMembers = (await CommonReadCall(req, res, next)) || [];

      let memberCounter = existingMembers.length;

      const updateMembers = [];
      const newMembers = [];

      for (const mem of payload.Members) {
        if (mem.MemberID && mem.MemberID.trim() !== "") {
          updateMembers.push({
            data: {
              MemberID: mem.MemberID,
              UserID: mem.UserID,
              Salutation: mem.Salutation,
              Name: mem.Name,
              DateOfBirth: mem.DateOfBirth,
              Relation: mem.Relation || "",
              Gender: mem.Gender || "",
            },
            filters: { MemberID: mem.MemberID },
          });
        } else {
          newMembers.push({
            MemberID: payload.MemberID,
            UserID: payload.UserID || "",
            Salutation: mem.Salutation,
            Name: mem.Name,
            DateOfBirth: mem.DateOfBirth,
            Relation: mem.Relation || "",
            Gender: mem.Gender || "",
          });
        }
      }

      if (updateMembers.length > 0) {
        req.body.tableName = "HM_Members";
        req.body.data = updateMembers;
        await CommounMultipalUpdate(req, res, next);
      }

      if (newMembers.length > 0) {
        req.body.tableName = "HM_Members";
        req.body.data = newMembers;
        await CommonCreateCall(req, res, next);
      }
    }

    // 5️⃣ Update or Create HM_BookingFacilityItems
    if (payload.FacilityItems && payload.FacilityItems.length > 0) {
      for (const item of payload.FacilityItems) {
        if (item.FacilityID) {
          // ------- UPDATE -------
          req.body.tableName = "HM_BookingFacilityItems";
          req.body.data = [
            {
              data: item,
              filters: { FacilityID: item.FacilityID }, // specific filter for that item
            },
          ];
          await CommounMultipalUpdate(req, res, next);
        } else {
          // ------- CREATE -------
          req.body.tableName = "HM_BookingFacilityItems";
          item.FacilityID = randomUUID();
          req.body.data = item;
          await CommonCreateCall(req, res, next);
        }
      }
    }
    
    // 6️⃣ Update HM_Payment (Only when PaymentDetails exist)
    if (payload.PaymentDetails && payload.PaymentDetails.length > 0) {
      req.body.tableName = "HM_Payment";
      req.body.data = payload.PaymentDetails.map((b) => ({
        data: b,
        filters: filters,
      }));
      await CommounMultipalUpdate(req, res, next);
    }
      if(payload.Booking?.[0]?.Status !=="Cancelled" && payload.Booking?.[0]?.Status !=="Completed") {
       req.body.tableName = "HM_BookingHistory";
       req.body.data={
        ID:randomUUID(),
        BookingID: payload.Booking?.[0]?.BookingID || "",
        Date: new Date().toISOString(),
        Comment: sMessage ? sMessage : "Booking details updated",
        Name: LoginName || "",
        Status: payload.Booking?.[0]?.Status || "",
       }
      await CommonCreateCall(req, res, next);
      }
      

    //  7️⃣ SEND CANCEL MAIL
    for (const booking of cancelledBookings) {
      req.body = {
        UserName: payload.CustomerName || "Customer",
        Salutation: payload.Salutation,
        toEmailID: payload.CustomerEmail || "",
        BedType: booking.BedType,
        RentPrice: formatAmount(booking.RentPrice),
        BookingDate: formatDate(booking.BookingDate),
        StartDate: formatDate(booking.StartDate),
        EndDate: formatDate(booking.EndDate),
        Guests: booking.NoOfPersons || "1",
        PropertyName: propertyName || "",
        PropertyMobileNo: propertyMobileNo || "",
        PropertyEmail: propertyEmail || "",
        PropertyType: propertyType || "",
        Currency: booking.Currency || "",
        BookingID: booking.BookingID,
        VendorEmail:sVendorEmail
      };

       req.body.tableName = "HM_BookingHistory";
       req.body.data={
        ID:randomUUID(),
        BookingID: payload.Booking?.[0]?.BookingID || "",
        Date: new Date().toISOString(),
        Comment:  "Booking Cancelled",
        Name: LoginName || "",
        Status: payload.Booking?.[0]?.Status || "",
       }
      await CommonCreateCall(req, res, next);

      await BookingCancelledEmail(req, res, next, pdfAttachment);
    }

    // 8️⃣ SEND CHECKOUT COMPLETED MAIL
    for (const booking of completedBookings) {
      req.body = {
        CustomerName: booking.CustomerName || "Customer",
        toEmailID: booking.CustomerEmail || "",
        BookingID: booking.BookingID,
        RoomNo: booking.RoomNo,
        CheckoutDate: formatDate(booking.EndDate),
        PropertyName: propertyName || "",
        PropertyMobileNo: propertyMobileNo || "",
        PropertyEmail: propertyEmail || "",
        PropertyType: propertyType || "",
        Currency: booking.Currency || "",
        VendorEmail:sVendorEmail
      };

      req.body.tableName = "HM_BookingHistory";

       req.body.data={
        ID:randomUUID(),
        BookingID: payload.Booking?.[0]?.BookingID || "",
        Date: new Date().toISOString(),
        Comment:  "Booking Completed",
        Name: LoginName || "",
        Status: payload.Booking?.[0]?.Status || "",
       }
      await CommonCreateCall(req, res, next);

      await CheckoutCompletedEmail(req, res, next);
    }

    if (payload.Booking && payload.Booking.length > 0) {

      for (const booking of payload.Booking) {

        // Skip email when AdminUpdated = YES
        // if (booking?.AdminUpdated === "YES") {
        //   continue;
        // }

        // Skip cancel bookings
        if (booking.Status === "Cancelled") {
          continue;
        }

        // Skip completed bookings
        if (booking.Status === "Completed") {
          continue;
        }

        // Skip Assigned bookings
        // if (booking.Status === "Assigned") {
        //   continue;
        // }

        const emailPayload = {
          UserName: payload.CustomerName || "Customer",
          Salutation: payload.Salutation,
          BookingID: booking.BookingID,
          toEmailID: payload.CustomerEmail || "",
          BedType: booking.BedType,
          RentPrice: formatAmount(booking.RentPrice),
          BookingDate: formatDate(booking.BookingDate),
          StartDate: formatDate(booking.StartDate),
          EndDate: formatDate(booking.EndDate),
          Guests: booking.NoOfPersons || "1",
          MemberID: booking.MemberID || "",
          PropertyName: propertyName || "",
          PropertyMobileNo: propertyMobileNo || "",
          PropertyEmail: propertyEmail || "",
          PropertyType: booking.PropertyType || "",
          EditedSections: payload.EditedSections, 
          AdminUpdated: payload.Booking?.[0]?.AdminUpdated || "",
          Currency: booking.Currency || "",
          VendorEmail:sVendorEmail

        };

        const originalBody = req.body;
        req.body = emailPayload;

        await BookingEditEmail(req, res, next, pdfAttachment);

        req.body = originalBody;
      }
    }

    return res.status(200).send({
      success: true,
      message: "Customer details updated successfully!",
    });
  } catch (error) {
    return res.status(500).send({
      success: false,
      message: "Technical error, please contact admin",
      error: error.message,
    });
  }
}

async function BookingEditEmail(req, res, next, pdfAttachment) {
  try {
    req.body.tableName = "EmailContent";

    if (req.body.AdminUpdated === "YES") {
      req.body.filters = { Type: "AdminBookingEdit" };

    } else {
      req.body.filters = { Type: "BookingEdit" };
    }

    var emailContentData = await CommonReadCall(req, res, next);
    if (!emailContentData || emailContentData.length === 0) {
      return res
        .status(404)
        .send({ success: false, message: "Email content not found" });
    }

    var emailContent = emailContentData[0];

    const from = emailContent.FormEmailId;
    const fromName = emailContent.FormName;

    const to = [req.body.toEmailID];
    const toName = req.body.UserName;
    let subject = emailContent.Subject;

    let attachments = [];

    if (pdfAttachment && pdfAttachment.content) {
      attachments.push({
        filename: pdfAttachment.fileName || "BookingVoucher.pdf",
        content: Buffer.from(pdfAttachment.content, "base64"),
        contentType: pdfAttachment.mimeType || "application/pdf",
      });
    }

    subject = subject
      .replaceAll("<PropertyName>", req.body.PropertyName || "")
      .replaceAll("<PropertyType>", req.body.PropertyType || "")




    const encodedCustomerID = Buffer.from(String(req.body.BookingID)).toString("base64");
    const encodedMemberID = Buffer.from(String(req.body.MemberID)).toString("base64");

    let propertyMobileNo = req.body.PropertyMobileNo || "";

    // Ensure replacements are applied
    let body = `<p>Dear ${req.body.UserName},</p>
                    <p>${emailContent.Body}</p>`;

    body = body
      .replaceAll("<BookingID>", req.body.BookingID)
      .replaceAll("<CustomerName>", req.body.UserName)
      .replaceAll("<BookingDate>", req.body.BookingDate)
      .replaceAll("<StartDate>", req.body.StartDate)
      .replaceAll("<Salutation>", req.body.Salutation)
      .replaceAll("<EndDate>", req.body.EndDate)
      .replaceAll("<RentPrice>", req.body.RentPrice)
      .replaceAll("<Currency>", req.body.Currency)
      .replaceAll("<BedType>", req.body.BedType)
      .replaceAll("<Guests>", req.body.Guests)
      .replaceAll("<MemberID>", req.body.MemberID)
      .replaceAll("<PropertyName>", req.body.PropertyName || "")
      .replaceAll("<PropertyType>", req.body.PropertyType || "")
      .replaceAll("<PropertyMobileNo>", propertyMobileNo || "")
      .replaceAll("<PropertyEmail>", req.body.PropertyEmail || "")
      .replaceAll("<EncodedMemberID>", encodedMemberID)
      .replaceAll("<EncodedCustomerID>", encodedCustomerID)
      .replaceAll(
        "<EditedSections>",
        Array.isArray(req.body.EditedSections) && req.body.EditedSections.length > 0
          ? "<strong>The document details associated with your booking have been updated.</strong>"
          : ""
      )


    const CC = [req.body.VendorEmail];;
    const replyTo = emailContent.ReplyToEmailId;

    await CommonSendEmail(req, from, fromName, to, toName, subject, body, CC, replyTo, attachments);
  }
  catch (error) {
    return res.status(500).send({ success: false, message: "Internal server error" });
  }
}

async function BookingCancelledEmail(req, res, next, pdfAttachment) {
  try {
    req.body.tableName = "EmailContent";
    req.body.filters = { Type: "BookingCancelled" };

    const emailContentData = await CommonReadCall(req, res, next);
    if (!emailContentData || emailContentData.length === 0) return;

    const emailContent = emailContentData[0];

    const from = emailContent.FormEmailId;
    const fromName = emailContent.FormName;
    const to = [req.body.toEmailID];
    const toName = req.body.UserName;
    let subject = emailContent.Subject;

    let attachments = [];

    if (pdfAttachment && pdfAttachment.content) {
      attachments.push({
        filename: pdfAttachment.fileName || "BookingVoucher.pdf",
        content: Buffer.from(pdfAttachment.content, "base64"),
        contentType: pdfAttachment.mimeType || "application/pdf",
      });
    }
        const encodedCustomerID = Buffer.from(String(req.body.BookingID)).toString("base64");


    subject = subject
      .replaceAll("<PropertyName>", req.body.PropertyName || "")
      .replaceAll("<PropertyType>", req.body.PropertyType || "");

    let body = `<p>Dear ${req.body.UserName},</p>
                <p>${emailContent.Body}</p>`;

    let propertyMobileNo = req.body.PropertyMobileNo || "";

    body = body
      .replaceAll("<BookingDate>", req.body.BookingDate)
      .replaceAll("<UserName>", req.body.UserName)
      .replaceAll("<BookingID>", req.body.BookingID)
      .replaceAll("<Salutation>", req.body.Salutation)
      .replaceAll("<StartDate>", req.body.StartDate)
      .replaceAll("<EndDate>", req.body.EndDate)
      .replaceAll("<RentPrice>", req.body.RentPrice)
      .replaceAll("<BedType>", req.body.BedType)
      .replaceAll("<Guests>", req.body.Guests || "1")
      .replaceAll("<Currency>", req.body.Currency)
      .replaceAll("<PropertyName>", req.body.PropertyName || "")
      .replaceAll("<PropertyType>", req.body.PropertyType || "")
      .replaceAll("<PropertyMobileNo>", propertyMobileNo || "")
      .replaceAll("<PropertyEmail>", req.body.PropertyEmail || "")
      .replaceAll("<EncodedCustomerID>", encodedCustomerID);


    const CC = [req.body.VendorEmail];
    const replyTo = emailContent.ReplyToEmailId;

    await CommonSendEmail(req, from, fromName, to, toName, subject, body, CC, replyTo, attachments);
  } catch (error) {
    return res.status(500).send({ success: false, message: "Internal server error" });
  }
}

async function CheckoutCompletedEmail(req, res, next) {
  try {
    req.body.tableName = "EmailContent";
    req.body.filters = { Type: "HM_CheckoutNotification" };

    const emailContentData = await CommonReadCall(req, res, next);
    if (!emailContentData || emailContentData.length === 0) return;

    const emailContent = emailContentData[0];

    const from = emailContent.FormEmailId;
    const fromName = emailContent.FormName;
    const to = [req.body.toEmailID];
    const toName = req.body.CustomerName;
    let subject = emailContent.Subject;

    // let attachments = [];

    // if (pdfAttachment && pdfAttachment.content) {
    //   attachments.push({
    //     filename: pdfAttachment.fileName || "BookingVoucher.pdf",
    //     content: Buffer.from(pdfAttachment.content, "base64"),
    //     contentType: pdfAttachment.mimeType || "application/pdf",
    //   });
    // }

    subject = subject
      .replaceAll("<PropertyName>", req.body.PropertyName || "")
      .replaceAll("<PropertyType>", req.body.PropertyType || "");

    const encodedBookingID = Buffer.from(String(req.body.BookingID)).toString(
      "base64",
    );

    let body = emailContent.Body;

    let propertyMobileNo = req.body.PropertyMobileNo || "";

    body = body
      .replaceAll("<CustomerName>", req.body.CustomerName)
      .replaceAll("<Salutation>", req.body.Salutation)
      .replaceAll("<BookingID>", encodedBookingID)
      .replaceAll("<RoomNo>", req.body.RoomNo)
      .replaceAll("<CheckoutDate>", req.body.CheckoutDate)
      .replaceAll("<Booking>", req.body.BookingID)
      .replaceAll("<Currency>", req.body.Currency)
      .replaceAll("<PropertyName>", req.body.PropertyName || "")
      .replaceAll("<PropertyType>", req.body.PropertyType || "")
      .replaceAll("<PropertyMobileNo>", propertyMobileNo || "")
      .replaceAll("<PropertyEmail>", req.body.PropertyEmail || "");

    const CC = [req.body.VendorEmail];
    const replyTo = emailContent.ReplyToEmailId;

    await CommonSendEmail(req, from, fromName, to, toName, subject, body, CC, replyTo);
  } catch (error) {
    return res.status(500).send({ success: false, message: "Internal server error" });
  }
}

async function deleteHM_Customer(req, res, next) {
  try {
    req.body.tableName = "HM_Customer";
    var data = await CommonDeleteCall(req, res, next);
    res.send({ success: true, data });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: error || "Technical error, please contact the administrator",
    });
  }
}

async function getBranchHotelData(req, res, next) {
  try {
    req.body.filters = {};
    if (req.query.BranchCode)
      req.body.filters.BranchCode = req.query.BranchCode.split(",");

    req.body.tableName = "HM_BedType";
    const HM_BedType = await CommonReadWithFilters(req, res, next);

    req.body.tableName = "HM_Rooms";
    const HM_Rooms = await CommonReadWithFilters(req, res, next);

    req.body.tableName = "HM_Payment";
    const HM_Payment = await CommonReadWithFilters(req, res, next);

    req.body.tableName = "HM_Branch";
    req.body.filters = {};
    req.body.selectedFields = ["Name", "BranchID", "City", "Country", "State", "LandMark", "Address", "Type", "Value", "GSTIN",
      "GeoLocation", "CheckinTime", "CheckoutTime", "EmailID", "PropertyType", "STD", "Contact", "Pincode", "Penalty", "Currency", "Status",
      "StartingPrice", "EditBefore"];
    if (req.query.BranchID)
      req.body.filters.BranchID = req.query.BranchID.split(",");
    const HM_Branch = await CommonReadWithFilters(req, res, next);

    res.send({ success: true, HM_BedType, HM_Rooms, HM_Branch, HM_Payment });
  } catch (error) {
    return res.status(500).send({
      success: false,
      message: "Technical error, please contact admin",
      error: error.message,
    });
  }
}

async function getHM_Members(req, res, next) {
  try {
    req.body.filters = {};
    req.body.tableName = "HM_Members";
    if (req.query.BookingID) req.body.filters.BookingID = req.query.BookingID;
    if (req.query.UserID) req.body.filters.UserID = req.query.UserID;
    if (req.query.BranchCode)
      req.body.filters.BranchCode = req.query.BranchCode.split(",");

    // Step 1: Get Members
    const members = await CommonReadWithFilters(req, res, next);

    // Step 2: Extract MemberIDs
    const memberIDs = members.map((m) => m.MemberID);

    // Step 3: Get Documents
    let documents = [];
    if (memberIDs.length > 0) {
      req.body = {
        tableName: "HM_CustomerDocument",
        filters: {
          MemberID: memberIDs,
        },
      };

      documents = await CommonReadWithFilters(req, res, next);
    }

    // Step 4: Map documents to members + convert File to base64
    const mappedData = members.map((member) => {
      const memberDocs = documents
        .filter((doc) => doc.MemberID === member.MemberID)
        .map((doc) => {
          let fileData = doc.File;
          if (fileData && Buffer.isBuffer(fileData)) {
            fileData = fileData.toString("base64");
          }
          return {
            ...doc,
            File: fileData,
          };
        });

      return {
        ...member,
        Documents: memberDocs,
      };
    });

    res.send({ success: true, data: mappedData });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: error || "Technical error, please contact the administrator",
    });
  }
}

async function SendReminder(req, res, next) {
  try {

    const branchCode = req.query.BranchCode;
    const paymentType = req.query.PaymentType;
    const month = req.query.Month;       // 08
    const year = req.query.Year;         // 2026
    const WMonth = req.query.WMonth;
    const PropertyType = req.query.PropertyType;


    // --------------------------------------------------
    // 1. Get Assigned bookings
    // --------------------------------------------------

    req.body.filters = {
      Status: ["Assigned"]
    };

    if (branchCode) {
      req.body.filters.BranchCode = branchCode.split(",");
    }

    if (paymentType) {
      req.body.filters.PaymentType = [paymentType];
    }

    // --------------------------------------------------
    // Create date range
    // --------------------------------------------------

    let selectedYear = year ? Number(year) : null;
    let selectedMonth = month ? Number(month) : null;

    let filterStartDate = null;
let filterEndDate = null;

    if (selectedYear) {

      let startDate;
      let endDate;

      if (selectedMonth) {
        // Month-wise
        startDate = new Date(selectedYear,selectedMonth - 1,1);
        endDate = new Date(selectedYear,selectedMonth,0);
      } else {
        // Year-wise
        startDate = new Date(selectedYear,0,1);
        endDate = new Date(selectedYear,11,31);
      }

    filterStartDate = formatDate(startDate)
        .split("/")
        .reverse()
        .join("-");

    filterEndDate = formatDate(endDate)
        .split("/")
        .reverse()
        .join("-");

    if (filterStartDate && filterEndDate) {

    req.body.filters.StartDate = {
        lte: filterEndDate
    };

    req.body.filters.EndDate = {
        gte: filterStartDate
    };
}
    }

    req.body.selectedFields = [
      "BookingID",
      "BranchCode",
      "PaymentType",
      "Status",
      "CustomerEmail",
      "StartDate",
      "EndDate"
    ];

    req.body.tableName = "HM_Booking";

    const Booking = await CommonReadDateFilters(
      req,
      res,
      next
    );

    // --------------------------------------------------
    // No assigned bookings
    // --------------------------------------------------

    if (!Booking || Booking.length === 0) {
      return res.send({
        success: true,
        data: [],
        count: 0,
        message: "No assigned bookings found."
      });
    }

    // --------------------------------------------------
    // 2. Get Booking IDs
    // --------------------------------------------------

    const bookingIds = Booking
      .map(item => item.BookingID)
      .filter(Boolean);

    // --------------------------------------------------
    // 3. Get invoices
    // --------------------------------------------------

    req.body.filters = {
      BookingID: bookingIds
    };

    // --------------------------------------------------
    // Apply InvoiceDate filter
    // --------------------------------------------------

    if (selectedYear) {

      let invoiceStartDate;
      let invoiceEndDate;

      if (selectedMonth) {
        invoiceStartDate = new Date(selectedYear,selectedMonth - 1,1);
        invoiceEndDate = new Date(selectedYear,selectedMonth,0);
      } else {

        invoiceStartDate = new Date(selectedYear, 0,1);
        invoiceEndDate = new Date(selectedYear,11,31);
      }

      req.body.filters.MonthDate = [
        formatDate(invoiceStartDate).split("/").reverse().join("-"),
        formatDate(invoiceEndDate).split("/").reverse().join("-")
      ];
    }

    req.body.selectedFields = [
      "BookingID",
      "InvNo",
      "MonthDate",
      "Status"
    ];

    req.body.tableName = "HM_ManageInvoice";

    const Invoices = await CommonReadWithFilters(req,res,next);

    // --------------------------------------------------
    // 4. Find bookings without invoice / partial invoice
    // --------------------------------------------------

    const invoiceBookingIds = new Set(
      (Invoices || []).map(invoice => invoice.BookingID)
    );

    const partialInvoiceBookingIds = new Set(
      (Invoices || [])
        .filter(invoice =>
          invoice.Status &&
          (
            invoice.Status.toLowerCase() === "payment partial" ||
            invoice.Status.toLowerCase() === "submitted"
          )
        )
        .map(invoice => invoice.BookingID)
    );

    const reminderData = Booking
      .filter(booking => {

        // No invoice
        if (!invoiceBookingIds.has(booking.BookingID)) {
          return true;
        }

        // Invoice exists but partially paid/submitted
        if (partialInvoiceBookingIds.has(booking.BookingID)) {
          return true;
        }

        return false;
      })
      .map(booking => ({
        CustomerEmail: booking.CustomerEmail
      }));

    // --------------------------------------------------
    // 5. Prepare emails
    // --------------------------------------------------

    req.body.emails = reminderData
      .map(item => item.CustomerEmail)
      .filter(Boolean);

    req.body.WMonth = WMonth;
    req.body.year = year;
    req.body.PropertyType = PropertyType;


    await sendreminderEmail(req, res, next);

    return res.send({
      success: true
    });

  } catch (error) {

    return res.status(500).send({
      success: false,
      message: "Technical error, please contact admin",
      error: error.message
    });
  }
}
async function sendreminderEmail(req, res, next) {
  try {
    req.body.tableName = "EmailContent";
    req.body.filters = { Type: "HM_SendReminder" };

    const emailContentData = await CommonReadCall(req, res, next);
    if (!emailContentData || emailContentData.length === 0) return;

    const emailContent = emailContentData[0];

    const from = emailContent.FormEmailId;
    const fromName = emailContent.FormName;
    const to = [req.body.toEmailID];
    const toName = req.body.CustomerName;
    let subject = emailContent.Subject;

    
    subject = subject
      .replaceAll("<PropertyType>", req.body.PropertyType || "");

    let body = emailContent.Body;

    const month =
    req.body.WMonth === "undefined" || req.body.WMonth == null
        ? ""
        : req.body.WMonth;


      body = body
        .replaceAll("<Month>", month)
        .replaceAll("<Year>", req.body.year)
        .replaceAll("<PropertyType>", req.body.PropertyType)

    const CC = [];

    const BCC = (req.body.emails || "")


    const replyTo = emailContent.ReplyToEmailId;

    const attachments = []

    await CommonSendEmail(req, from, fromName, to, toName, subject, body, CC, replyTo, attachments, BCC);
  } catch (error) {
    return res.status(500).send({ success: false, message: "Internal server error" });
  }
}
async function getRoomBookingSummary(req, res, next) {
    try {

        // --------------------------------------------------
        // 1. Request Parameters
        // --------------------------------------------------
        const requestedStartDate = req.query.StartDate || "";
        const requestedEndDate = req.query.EndDate || "";

        const branchCode = req.query.BranchCode || "";
        const bedTypeName = req.query.Name || "";
        const acType = req.query.ACType || "";
        const propertyType = req.query.PropertyType || "";
        const bookingID = req.query.BookingID || "";


        const bedType = `${bedTypeName} - ${acType}`;


        // --------------------------------------------------
        // 2. Read Bed Type
        // --------------------------------------------------
        req.body.filters = {
            BranchCode: branchCode,
            ACType: acType,
            Name: bedTypeName,
        };

        req.body.tableName = "HM_BedType";

        const bedTypeResult =
            await CommonReadWithFilters(req, res, next);

        const BedType = Array.isArray(bedTypeResult)
            ? bedTypeResult[0]
            : bedTypeResult;

        const noOfPerson =
            Number(BedType?.NoOfPerson) || 0;


        // --------------------------------------------------
        // 3. Read Rooms
        // --------------------------------------------------
        req.body.filters = {
            BranchCode: branchCode,
            BedTypeName: bedType
        };

        req.body.tableName = "HM_Rooms";

        const HM_Rooms =
            (await CommonReadWithFilters(req, res, next)) || [];

const activeRooms = HM_Rooms.filter(
    (room) =>
        String(room.Status || "").toLowerCase() === "active"
);

const inactiveRooms = HM_Rooms.filter(
    (room) =>
        String(room.Status || "").toLowerCase() === "inactive"
);
        // --------------------------------------------------
        // 4. Read Bookings
        // --------------------------------------------------
        req.body.filters = {
            BranchCode: branchCode,
            BedType: bedType,

            // Read all statuses
            Status: [
                "New",
                "Assigned",
                "Confirmed",
                "Completed"
            ]
        };

        req.body.tableName = "HM_Booking";

        const HM_Booking =
            (await CommonReadWithFilters(req, res, next)) || [];


        // --------------------------------------------------
        // 5. Requested Date Range
        // --------------------------------------------------
        const requestStart = requestedStartDate
            ? new Date(requestedStartDate)
            : null;

        const requestEnd = requestedEndDate
            ? new Date(requestedEndDate)
            : null;


        // --------------------------------------------------
        // 6. Date Overlap Check
        // --------------------------------------------------
      const isBookingActive = (booking) => {

    // --------------------------------------------------
    // 1. Exclude Current Booking While Editing
    // --------------------------------------------------
    if (
        bookingID &&
        String(booking.BookingID) === String(bookingID)
    ) {
        return false;
    }

    if (!booking.StartDate || !booking.EndDate) {
        return false;
    }

    // --------------------------------------------------
    // 2. No Date Filter
    // --------------------------------------------------
    if (!requestStart && !requestEnd) {
        return true;
    }

    // --------------------------------------------------
    // 3. Normalize Dates (Ignore Time)
    // --------------------------------------------------
    const getDateOnly = (date) => {
        const d = new Date(date);

        return new Date(
            d.getFullYear(),
            d.getMonth(),
            d.getDate()
        ).getTime();
    };

    const bookingStart = getDateOnly(booking.StartDate);
    const bookingEnd = getDateOnly(booking.EndDate);

    const requestStartTime = requestStart
        ? getDateOnly(requestStart)
        : null;

    const requestEndTime = requestEnd
        ? getDateOnly(requestEnd)
        : null;

    // Invalid dates
    if (
        Number.isNaN(bookingStart) ||
        Number.isNaN(bookingEnd)
    ) {
        return false;
    }

    // --------------------------------------------------
    // 4. Date Overlap Check
    // --------------------------------------------------

    // Start Date + End Date
    if (
        requestStartTime !== null &&
        requestEndTime !== null
    ) {
        return (
            bookingStart < requestEndTime &&
            bookingEnd > requestStartTime
        );
    }

    // Only Start Date
    if (requestStartTime !== null) {
        return bookingEnd > requestStartTime;
    }

    // Only End Date
    if (requestEndTime !== null) {
        return bookingStart < requestEndTime;
    }

    return true;
};



        // --------------------------------------------------
        // 7. Filter Active Bookings
        // --------------------------------------------------
        const activeBookings = HM_Booking.filter(
            (booking) => isBookingActive(booking)
        );


        // --------------------------------------------------
        // 8. Count Status Wise
        // --------------------------------------------------
        const newCount = activeBookings.filter(
            (booking) =>
                String(booking.Status).toLowerCase() === "new"
        ).length;


        const assignedCount = activeBookings.filter(
            (booking) =>
                String(booking.Status).toLowerCase() === "assigned"
        ).length;


        const confirmedCount = activeBookings.filter(
            (booking) =>
                String(booking.Status).toLowerCase() === "confirmed"
        ).length;

         const completedCount = activeBookings.filter(
            (booking) =>
                String(booking.Status).toLowerCase() === "completed"
        ).length;


        // --------------------------------------------------
        // 9. Total Capacity
        // --------------------------------------------------
        let totalCapacity = 0;


        if (
            propertyType === "PG" ||
            propertyType === "Hostel"
        ) {

            // Example:
            // 10 rooms × 4 persons = 40 capacity

            totalCapacity =
                activeRooms.length * noOfPerson;

            totalinactiveCapacity =
                inactiveRooms.length * noOfPerson;

        } else {

            // Hotel:
            // Each room = 1 capacity

            totalCapacity =
                activeRooms.length;
            totalinactiveCapacity =
                inactiveRooms.length;
        }


        // --------------------------------------------------
        // 10. Calculate Booked Capacity
        // --------------------------------------------------
        let bookedCount = 0;


        if (
            propertyType === "PG" ||
            propertyType === "Hostel"
        ) {

            // Each booking occupies one bed/person

            bookedCount =
                activeBookings.length;

        } else {

            // Hotel:
            // One room can have multiple booking records,
            // but room is counted only once.

            bookedCount = activeBookings.filter((booking) => {

    const status = String(
        booking.Status || ""
    ).toLowerCase();

    return (
        status === "new" ||
        status === "assigned" ||
        status === "confirmed" || 
        status === "completed"
    );

}).length;
              
        }


        // --------------------------------------------------
        // 11. Available Capacity
        // --------------------------------------------------
        const availableCount = Math.max(
            totalCapacity - bookedCount,
            0
        );


        // --------------------------------------------------
        // 12. Overall Status
        // --------------------------------------------------
        let roomStatus = "Available";


        if (availableCount === 0) {

            roomStatus = "Fully Booked";

        } else if (bookedCount > 0) {

            roomStatus = "Partially Available";
        }


        // --------------------------------------------------
        // 13. Response
        // --------------------------------------------------
        return res.status(200).json({

            success: true,

            BranchCode: branchCode,

            BedType: bedType,

            ACType: acType,

            PropertyType: propertyType,

            StartDate:
                requestedStartDate || null,

            EndDate:
                requestedEndDate || null,

            totalRooms:
                HM_Rooms.length,

            totalCapacity:
                totalCapacity,

            InactiveRooms: totalinactiveCapacity,

            bookedCount:
                bookedCount,

            availableCount:
                availableCount,

            new:
                newCount,

            assigned:
                assignedCount,

            confirmed:
                confirmedCount,

            completed:
                completedCount,

            roomStatus:
                roomStatus,

            available:
                availableCount > 0
        });


    } catch (error) {

        return res.status(500).json({

            success: false,

            message:
                "Something went wrong.",

            error:
                error.message
        });
    }
}

exports.HM_Customer = {
  getHM_Customer,
  postHM_Customer,
  putHM_Customer,
  deleteHM_Customer,
  getBranchHotelData,
  getHM_Members,
  getavailableRooms,
  SendReminder,
  getConfirmavailableRooms,
  getRoomBookingSummary
};
