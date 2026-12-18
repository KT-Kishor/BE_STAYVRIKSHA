const { randomUUID } = require("crypto");
const {
  CommonReadCall,
  CommonCreateCall,
  CommonUpdateCall,
  CommonDeleteCall,
  CommonReadWithFilters,
  CommonSendEmail,
} = require("./CommonController");

async function getHM_Booking(req, res, next) {
  try {
    req.body.filters = {};
    req.body.tableName = "HM_Booking";
    if (req.query.Status) req.body.filters.Status = req.query.Status;
    if (req.query.BookingID) req.body.filters.BookingID = req.query.BookingID;
    if (req.query.RoomNo) req.body.filters.RoomNo = req.query.RoomNo;
    if (req.query.UserID) req.body.filters.UserID = req.query.UserID;
    if (req.query.BranchCode)
      req.body.filters.BranchCode = req.query.BranchCode.split(",");
    const commentData = await CommonReadWithFilters(req, res, next);
    res.send({
      success: true,
      commentData,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: error || "Technical error, please contact the administrator",
    });
  }
}
async function getHM_BookingHistory(req, res, next) {
  try {
    req.body.filters = {};
    req.body.tableName = "HM_BookingHistory";
    if (req.query.BookingID) req.body.filters.BookingID = req.query.BookingID; 
    const commentData = await CommonReadWithFilters(req, res, next);
    res.send({
      success: true,
      commentData,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: error || "Technical error, please contact the administrator",
    });
  }
}

async function postHM_Booking(req, res, next) {
  try {
    let data = req.body.data;
    data.BookingID = randomUUID();
    req.body.tableName = "HM_Booking";
    req.body.data = {
      ...data,
    };
    // Step 4: Create main Allowance record
    await CommonCreateCall(req, res, next);
    res.status(200).send({
      success: true,
      message: "Booking details saved successfully!",
      BookingID: data.BookingID,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message:
        error.message || "Technical error, please contact the administrator",
    });
  }
}

async function postHM_Health(req, res, next) {
  try {
    req.body.tableName = "EmailContent";
    req.body.filters = { Type: "HM_HealthInsurence" };

    var emailContentData = await CommonReadCall(req, res, next);
    if (!emailContentData || emailContentData.length === 0) {
      return res.status(404).send({ success: false, message: "Email content not found" });
    }

    var emailContent = emailContentData[0];

    const from = emailContent.FormEmailId;
    const fromName = emailContent.FormName;

    const to = emailContent.ToEmailID
    .split(",")
    .map(email => email.trim())
    .filter(Boolean);
    const toName = req.body.CustomerName;
    let subject = emailContent.Subject;
    const oData = req.body.data;

      const aAttachments = (req.body.data.aadhaarAttachments || []).map(function (oFile) {
    return {
        filename: oFile.fileName,
        content: Buffer.from(oFile.content, "base64"),
        contentType: oFile.mimeType
    };
});

const sMembersRows = (oData.Members || []).map(function (oMember) {
    return `
        <tr>
            <td style="border:1px solid #ccc; padding:8px;">
                Person ${oMember.MemberNumber}
            </td>
            <td style="border:1px solid #ccc; padding:8px;">
                ${formatDate(oMember.DateOfBirth) || ""}
            </td>
        </tr>
    `;
}).join("");

const sMembersTable = `
<table style="border-collapse: collapse; width: 60%; text-align: left;">
        <tr>
            <th style="border: 1px solid #ccc; padding: 8px; font-weight: bold; width: 30%;">Member</th>
            <th style="border: 1px solid #ccc; padding: 8px; font-weight: bold; width: 30%;">Date of Birth</th>
        </tr>
        ${sMembersRows}
    </table>
`;

       
    // Ensure replacements are applied
    let body = `<p>${emailContent.Body}</p>`;

    body = body
      .replaceAll("<CustomerName>", req.body.data.fullName)
      .replaceAll("<MobileNumber>", req.body.data.mobileNumber)
      .replaceAll("<Emailaddress>", req.body.data.email)
      .replaceAll("<TotalMembers>", req.body.data.NumberOfMembers)
      .replaceAll("<BloodGroup>", req.body.data.BloodGroup)

      .replaceAll("<Weight>", req.body.data.Weight)
      .replaceAll("<diseases>", req.body.data.diseases)

      .replaceAll("<MembersDetails>", sMembersTable);

    const CC = req.body.data.email ? [req.body.data.email] : [];
    const replyTo = emailContent.ReplyToEmailId;

    await CommonSendEmail(req, from, fromName, to, toName, subject, body, CC, replyTo,aAttachments);
    return res.status(200).send({
  success: true,
  message: "Health insurance information has been sent to the StayVriksha team. They will review and process your application."
});
  } catch (error) {
    return res.status(500).send({ success: false, message: "Internal server error" });
  }
}
async function postHM_Travel(req, res, next) {
  try {
    req.body.tableName = "EmailContent";
    req.body.filters = { Type: "HM_TravelInsurence" };

    var emailContentData = await CommonReadCall(req, res, next);
    if (!emailContentData || emailContentData.length === 0) {
      return res.status(404).send({ success: false, message: "Email content not found" });
    }

    var emailContent = emailContentData[0];

    const from = emailContent.FormEmailId;
    const fromName = emailContent.FormName;

        const to = emailContent.ToEmailID
    .split(",")
    .map(email => email.trim())
    .filter(Boolean);
    const toName = req.body.CustomerName;
    let subject = emailContent.Subject;
    const oData = req.body.data;

  const aAttachments = (req.body.data.passportAttachments || []).map(function (oFile) {
    return {
        filename: oFile.fileName,
        content: Buffer.from(oFile.fileContent, "base64"),
        contentType: oFile.fileType
    };
});


const sMembersRows = (oData.travellersData || []).map(function (oMember) {
    return `
        <tr>
            <td style="border:1px solid #ccc; padding:5px;">
                Person ${oMember.fullName}
            </td>
            <td style="border:1px solid #ccc; padding:5px;">
                ${formatDate(oMember.dateOfBirth) || ""}
            </td>
             <td style="border:1px solid #ccc; padding:5px;">
                ${oMember.passportNumber || ""}
            </td>
              <td style="border:1px solid #ccc; padding:5px;">
                ${formatDate(oMember.passportExpiryDate) || ""}
            </td>
        </tr>
    `;
}).join("");

const sMembersTable = `
<table style="border-collapse: collapse; width: 80%; text-align: left;">
        <tr>
            <th style="border: 1px solid #ccc; padding: 5px; font-weight: bold; width: 25%;">Name</th>
            <th style="border: 1px solid #ccc; padding: 5px; font-weight: bold; width: 25%;">Date of Birth</th>
            <th style="border: 1px solid #ccc; padding: 5px; font-weight: bold; width: 25%;">Passport Number</th>
            <th style="border: 1px solid #ccc; padding: 5px; font-weight: bold; width: 25%;">Passport Expiry Date</th>
        </tr>
        ${sMembersRows}
    </table>
`;
var destination=Array.isArray(req.body.data.destination)? req.body.data.destination.join(", ") : req.body.data.destination
       
    // Ensure replacements are applied
    let body = `<p>${emailContent.Body}</p>`;

    body = body
      .replaceAll("<type>", req.body.data.type)
      .replaceAll("<destination>",destination)
      .replaceAll("<startDate>", formatDate(req.body.data.startDate))
      .replaceAll("<endDate>",formatDate(req.body.data.endDate))
      .replaceAll("<totalTravellers>", req.body.data.totalTravellers)
      .replaceAll("<CustomerName>", req.body.data.Name || "Valued Customer")


      .replaceAll("<CustomerDetails>", sMembersTable);

    const CC = req.body.data.EmailID ? [req.body.data.EmailID] : [];
    const replyTo = emailContent.ReplyToEmailId;

    await CommonSendEmail(req, from, fromName, to, toName, subject, body, CC, replyTo, aAttachments);
    return res.status(200).send({
  success: true,
  message: "Travel insurance information has been sent to the StayVriksha team. They will review and process your application."
});
  } catch (error) {
    return res.status(500).send({ success: false, message: "Internal server error" });
  }
}

async function putHM_Booking(req, res, next) {
  try {
    const data = req.body.data;

    const customerEmail = data.CustomerEmail || "";
    const guests = data.Guests || "";
    const pdfAttachment = data.pdfAttachment;
    const propertyName = data.PropertyName || "";
    const propertyMobileNo = `${data.PropertySTD || ""} ${data.PropertyMobileNo || ""}`;
    const propertyEmail = data.PropertyEmail 
    const Salutation=data.Salutation
    const LoginName=data.LoginName
    const smessage=data.Message
    const sTextmessage=data.Textmessage
    const sGSTStatus=data.GSTStatus






    // Remove Non-DB Fields Before Update
    delete data.CustomerEmail;
    delete data.Guests;
    delete data.pdfAttachment;
    delete data.PropertyName;
    delete data.PropertySTD
    delete data.PropertyMobileNo;
    delete data.PropertyEmail;
    delete data.Salutation;
    delete data.LoginName;
    delete data.Message;
    delete data.Textmessage;
    delete data.GSTStatus;
    delete data.VendorEmail;







    // Prepare Email Payload
    const emailPayload = {
      CustomerName: data.CustomerName,
      BookingID: data.BookingID,
      CustomerEmail: customerEmail,
      BedType: data.BedType,
      RentPrice: formatAmount(data.RentPrice),
      BookingDate: formatDate(data.BookingDate),
      StartDate:formatDate(data.StartDate),
      EndDate:formatDate(data.EndDate),
      Guests: guests,
      MemberID: data.MemberID,
      RejectDesc: data.RejectDesc || "",
      PropertyName: propertyName,
      PropertyMobileNo: propertyMobileNo || "",
      PropertyEmail: propertyEmail || "",
      PropertyType : data.PropertyType,
      Currency:data.Currency  || ""
    };
     
    if(smessage && data.CustomerGSTIN){
      req.body.tableName = "HM_BookingHistory";
       req.body.data={
        ID:randomUUID(),
        BookingID: data.BookingID || "",
        Date: new Date().toISOString(),
        Comment: sTextmessage,
        Name: LoginName || "",
        Status: sGSTStatus || "",
       }
      await CommonCreateCall(req, res, next);
    }
    // Update Booking Table First
    req.body.tableName = "HM_Booking";

    req.body.data = data;
    req.body.filters = {
      BookingID: data.BookingID
    };

    const updateResponse = await CommonUpdateCall(req, res, next, pdfAttachment);

    // Send Email Only After Successful Update
    if (updateResponse && updateResponse.success !== false) {


      emailPayload.Salutation = Salutation;

      req.body = emailPayload;


      if (data.Status === "Confirmed" && !smessage) {

        await BookingConfirmEmail(req, res, next, pdfAttachment);

        req.body.tableName = "HM_BookingHistory";
       req.body.data={
        ID:randomUUID(),
        BookingID: data.BookingID || "",
        Date: new Date().toISOString(),
        Comment: "Booking confirmed",
        Name: LoginName || "",
        Status: data.Status || "",
       }
      await CommonCreateCall(req, res, next);

      } else if (data.Status === "Rejected") {

        await BookingRejectEmail(req, res, next,pdfAttachment);

        req.body.tableName = "HM_BookingHistory";
        req.body.data={
        ID:randomUUID(),
        BookingID: data.BookingID || "",
        Date: new Date().toISOString(),
        Comment: data.RejectDesc || "Booking rejected",
        Name: LoginName || "",
        Status: data.Status || "",
       }
      await CommonCreateCall(req, res, next);
      }
    }
    

    return res.status(200).send({
      success: true,
      message: "Booking details updated successfully!"
    });

  } catch (error) {

    return res.status(500).send({
      success: false,
      message:
        error.message ||
        "Technical error, please contact the administrator"
    });
  }
}

async function BookingConfirmEmail(req, res, next, pdfAttachment) {
  try {
    req.body.tableName = "EmailContent";
    req.body.filters = { Type: "BookingConfirm" };

    var emailContentData = await CommonReadCall(req, res, next);
    if (!emailContentData || emailContentData.length === 0) {
      return res.status(404).send({ success: false, message: "Email content not found" });
    }

    var emailContent = emailContentData[0];

    const from = emailContent.FormEmailId;
    const fromName = emailContent.FormName;

    const to = [req.body.CustomerEmail];
    const toName = req.body.CustomerName;
    let subject = emailContent.Subject;

    subject = subject
        .replaceAll("<PropertyName>", req.body.PropertyName || "")
        .replaceAll("<PropertyType>", req.body.PropertyType || "");

    const encodedCustomerID = Buffer.from(String(req.body.BookingID)).toString("base64");
    const encodedMemberID  = Buffer.from(String(req.body.MemberID)).toString("base64");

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
    let body = `<p>Dear ${req.body.CustomerName},</p>
                    <p>${emailContent.Body}</p>`;

    body = body
      .replaceAll("<BookingID>", req.body.BookingID)
      .replaceAll("<CustomerName>", req.body.CustomerName)
      .replaceAll("<Salutation>", req.body.Salutation)
      .replaceAll("<BookingDate>", req.body.BookingDate)
      .replaceAll("<StartDate>", req.body.StartDate)
      .replaceAll("<EndDate>", req.body.EndDate)
      .replaceAll("<RentPrice>", req.body.RentPrice)
      .replaceAll("<BedType>", req.body.BedType)
      .replaceAll("<Guests>", req.body.Guests)
      .replaceAll("<Currency>", req.body.Currency)
      .replaceAll("<PropertyName>", req.body.PropertyName || "")
      .replaceAll("<PropertyType>", req.body.PropertyType || "")
      .replaceAll("<PropertyMobileNo>", propertyMobileNo || "")
      .replaceAll("<PropertyEmail>", req.body.PropertyEmail || "")
      .replaceAll("<EncodedMemberID>", encodedMemberID)
      .replaceAll("<EncodedCustomerID>", encodedCustomerID);

     const CC = [req.body.PropertyEmail];
;
    const replyTo = emailContent.ReplyToEmailId;

    await CommonSendEmail(req, from, fromName, to, toName, subject, body, CC, replyTo, attachments);
  } catch (error) {
    return res.status(500).send({ success: false, message: "Internal server error" });
  }
}

async function BookingRejectEmail(req, res, next,pdfAttachment) {
  try {
    req.body.tableName = "EmailContent";
    req.body.filters = { Type: "BookingReject" };

    var emailContentData = await CommonReadCall(req, res, next);
    if (!emailContentData || emailContentData.length === 0) {
      return res.status(404).send({ success: false, message: "Email content not found" });
    }

    var emailContent = emailContentData[0];

    const from = emailContent.FormEmailId;
    const fromName = emailContent.FormName;

    const to = [req.body.CustomerEmail];
    const toName = req.body.CustomerName;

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
        .replaceAll("<PropertyType>", req.body.PropertyType || "");
        
    let propertyMobileNo = req.body.PropertyMobileNo || "";
    const encodedBookingID = Buffer.from(String(req.body.BookingID)).toString("base64");

    // Ensure replacements are applied
    let body = `<p>Dear ${req.body.CustomerName},</p>
                    <p>${emailContent.Body}</p>`;

    body = body
      .replaceAll("<BookingID>", req.body.BookingID)
      .replaceAll("<CustomerName>", req.body.CustomerName)
      .replaceAll("<Salutation>", req.body.Salutation)
      .replaceAll("<BookingDate>", req.body.BookingDate)
      .replaceAll("<StartDate>", req.body.StartDate)
      .replaceAll("<BedType>", req.body.BedType)
      .replaceAll("<EndDate>", req.body.EndDate)
      .replaceAll("<Guests>", req.body.Guests)
      .replaceAll("<RentPrice>", req.body.RentPrice)
      .replaceAll("<PropertyName>", req.body.PropertyName || "")
      .replaceAll("<Currency>", req.body.Currency)
      .replaceAll("<PropertyType>", req.body.PropertyType || "")
      .replaceAll("<PropertyMobileNo>", propertyMobileNo || "")
      .replaceAll("<PropertyEmail>", req.body.PropertyEmail || "")
      .replaceAll("<RejectDesc>", req.body.RejectDesc || "")
      .replaceAll("<encodedBookingID>", encodedBookingID);


    const CC = [req.body.PropertyEmail];
    const replyTo = emailContent.ReplyToEmailId;

    await CommonSendEmail(req, from, fromName, to, toName, subject, body, CC, replyTo,attachments);
  } catch (error) {
    return res.status(500).send({ success: false, message: "Internal server error" });
  }
}

function formatAmount(amount) {
  if (!amount) return "0.00";

  return Number(amount).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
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

async function deleteHM_Booking(req, res, next) {
  try {
    req.body.tableName = "HM_Booking";
    var data = await CommonDeleteCall(req, res, next);
    res.send({
      success: true,
      data,
      message: "Booking deleted successfully!",
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: error || "Technical error, please contact the administrator",
    });
  }
}

async function BookingBedTypeRoomReadCall(req, res, next) {
  try {
    const top = req.query.top;
    const skip = req.query.skip;
    const BranchCodes = req.query.BranchCode
      ? req.query.BranchCode.split(",")
      : [];
    const ACType = req.query.ACType;

    const createSubRequest = (customBody) => {
      return Object.assign(Object.create(Object.getPrototypeOf(req)), req, {
        body: customBody,
      });
    };

    // 1. Fetch Bed Types
    req.body.tableName = "HM_BedType";
    req.body.top = top;
    req.body.skip = skip;
    req.body.filters = {};
    if (BranchCodes.length > 0) req.body.filters.BranchCode = BranchCodes;
    if (ACType) req.body.filters.ACType = ACType;

    const HM_BedTypeData = await CommonReadWithFilters(req, res, next);

    if (!HM_BedTypeData || HM_BedTypeData.length === 0) {
      return res.send({
        success: true,
        data: { HM_BedType: [], HM_Rooms: [], HM_RoomCount: 0 },
      });
    }

    const bedTypeIDs = HM_BedTypeData.map((item) => item.ID);

    // 2. Parallel fetch (only 2 tables now)
    const fetchTasks = [
      CommonReadWithFilters(
        createSubRequest({
          tableName: "HM_BedTypeDetails",
          filters: { ID: bedTypeIDs },
        }),
        res,
        next,
      ),

      CommonReadWithFilters(
        createSubRequest({
          tableName: "HM_Rooms",
          filters: { BranchCode: BranchCodes,Status:"Active" },
        }),
        res,
        next,
      ),
    ];

    const [HM_BedTypeDetailsData, HM_RoomsData] = await Promise.all(fetchTasks);

    // 3. Map Details
    const detailsMap = {};
    (HM_BedTypeDetailsData || []).forEach((d) =>
      (detailsMap[d.ID] ||= []).push(d),
    );

    // 4. Merge BedType + Details + Photo Conversion
    const photoFields = ["Photo1", "Photo2", "Photo3", "Photo4", "Photo5"];
    let mergedData = HM_BedTypeData.flatMap((b) =>
      (detailsMap[b.ID] || []).map((d) => {
        const item = { ...b, ...d };
        photoFields.forEach((f) => {
          if (item[f] && Buffer.isBuffer(item[f])) {
            item[f] = item[f].toString("base64");
          }
        });
        return item;
      }),
    );

    // 5. Match Rooms (without feedback)
    const matchedRooms = mergedData.flatMap((bedType) => {
      const bedTypeName = `${bedType.Name} - ${bedType.ACType}`;
      return (HM_RoomsData || [])
        .filter(
          (r) =>
            r.BedTypeName === bedTypeName &&
            r.BranchCode === bedType.BranchCode,
        )
        .map((room) => ({
          ...room,
        }));
    });

    // 6. Room Count Calculation
    const hasACTypeFilter =
      typeof req.query.ACType === "string" && req.query.ACType.trim() !== "";
    const roomsForCount = hasACTypeFilter
      ? (HM_RoomsData || []).filter(
        (room) =>
          room.BedTypeName &&
          room.BedTypeName.endsWith(`- ${req.query.ACType}`),
      )
      : HM_RoomsData || [];

    const roomCountMap = {};
    roomsForCount.forEach((room) => {
      const key = `${room.BedTypeName}__${room.BranchCode}`;
      roomCountMap[key] = (roomCountMap[key] || 0) + 1;
    });

    return res.send({
      success: true,
      data: {
        HM_BedType: mergedData,
        HM_Rooms: matchedRooms,
        HM_RoomCount: Object.keys(roomCountMap).length,
      },
    });
  } catch (err) {
    return res.status(500).send({
      success: false,
      message: err.message || "Technical error",
    });
  }
}

async function HM_RoomsReadCall(req, res, next) {
  try {
    req.body.filters = {};
    if (req.query.BranchCode)
      req.body.filters.BranchCode = req.query.BranchCode.split(",");

    req.body.tableName = "HM_BedTypeDetails";
    let HM_BedTypeData = await CommonReadWithFilters(req, res, next);

    req.body.tableName = "HM_Rooms";
    let HM_Rooms = await CommonReadWithFilters(req, res, next);

    res.send({
      success: true,
      data: {
        HM_BedTypeData,
        HM_Rooms,
      },
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: error || "Technical error, please contact the administrator",
    });
  }
}

async function HM_CustomerReadCall(req, res, next) {
    try {
        // 1. Get Booking Data
        req.body.filters = {};

        if (req.query.BranchCode) {
            req.body.filters.BranchCode = req.query.BranchCode.split(",");
        }
        if (req.query.Status) req.body.filters.Status = req.query.Status;
        if (req.query.BookingID) req.body.filters.BookingID = req.query.BookingID;
        if (req.query.RoomNo) req.body.filters.RoomNo = req.query.RoomNo;
        if (req.query.UserID) req.body.filters.UserID = req.query.UserID;

        req.body.tableName = "HM_Booking";

        const HM_Booking = await CommonReadWithFilters(req, res, next);
        const bookingData = HM_Booking?.value || HM_Booking || [];


        // 2. Get Customer Data
        req.body.filters = {};
        req.body.tableName = "HM_Customer";

        const HM_Customer = await CommonReadWithFilters(req, res, next);
        const customerData = HM_Customer?.value || HM_Customer || [];


        // 3. Get Vendor Subscription Role
         var complaintDetails="";
        if(!req.query.BranchCode.includes(",")){
       req.body.tableName = "HM_Login";
req.body.filters = {};

req.body.filters.Status = "Active";
req.body.filters.Type = "Vendor";

const HM_Login = await CommonReadWithFilters(req, res, next);

let loginData = HM_Login?.value || HM_Login || [];

if (req.query.BranchCode) {
    const selectedBranchCodes = req.query.BranchCode
        .split(",")
        .map(code => code.trim());

    loginData = loginData.filter(item => {
        const branchCodes = (item.BranchCode || "")
            .split(",")
            .map(code => code.trim());

        return selectedBranchCodes.some(code =>
            branchCodes.includes(code)
        );
    });
}

const packageName = loginData[0]?.Subscription_Role;

        // 4. Get Package Feature Comparison
        req.body.filters = {};
        req.body.tableName = "Package_Feature_Comparison";

        req.body.filters.Application = "Complain Details";

        const featureData = await CommonReadWithFilters(req, res, next);


        // 5. Get Selected Package Complaint Permission
         complaintDetails = packageName 
            ? Number(featureData[0][packageName]) === 1
            : false;
      }


        // 6. Customer Mapping
        const customerMap = {};

        customerData.forEach((cust) => {
            customerMap[String(cust.BookingID)] = cust.CustomerName;
        });


        // 7. Final Booking Data
        const commentData = bookingData.map((book) => ({
            Status: book.Status,
            BookingID: book.BookingID,
            CustomerName: customerMap[String(book.BookingID)] || null,
            EndDate: book.EndDate,
            BranchCode: book.BranchCode,
            RaiseComplaint: complaintDetails 
        }));


        res.send({
            success: true,
            commentData
        });

    } catch (error) {
        console.error("HM_CustomerReadCall Error:", error);

        res.status(500).send({
            success: false,
            message:
                error?.message || "Technical error, please contact the administrator"
        });
    }
}

async function getHM_RaiseComplaint(req, res, next) {
    try {
        req.body.filters = {};
        req.body.tableName = "HM_Login";

        if (req.query.BranchCode) {
            req.body.filters.BranchCode = req.query.BranchCode;
        }

        req.body.filters.Status = "Active";
        req.body.filters.Type = "Vendor";

        const commentData = await CommonReadWithFilters(req, res, next);

        req.body.tableName = "Package_Feature_Comparison";
        req.body.filters = {};
        req.body.filters.Application = "Complain Details";

        const featureData = await CommonReadWithFilters(req, res, next);

            const packageName = commentData[0].Subscription_Role;

        const complaintDetails = featureData.map(feature =>
    Number(feature[packageName]) === 1 ? true : false
);

          

        res.send({
            success: true,
            RaiseComplaint: complaintDetails[0]
        });

    } catch (error) {
        res.status(500).send({
            success: false,
            message: error.message || "Technical error, please contact the administrator"
        });
    }
}

async function Documentcheck(req, res, next) {
  try {
    const {
      MemberID,
      CustomerEmail,
      CustomerName,
      UserID,
      BookingID,
      BranchName,
      STDCode,
      MobileNo,
      AdminEmail,
      StartDate,
      EndDate,
      BookingDate,
      BedType
    } = req.query;

    if (!MemberID) {
      return res.status(400).send({
        success: false,
        message: "MemberID is required for document validation"
      });
    }

    // Split all Member IDs
    const aMemberIDs = String(MemberID)
      .split(",")
      .map(id => id.trim())
      .filter(Boolean);

    // Store Member IDs whose document is missing
    const aMissingMemberIDs = [];

    // Check document for each MemberID
      req.body = {
        tableName: "HM_CustomerDocument",
        filters: {
          MemberID: aMemberIDs[0]
        }
      };

      const bHasRequiredDocument = await CommonReadCall(req, res, next);

  const oDocResult = (bHasRequiredDocument || []).filter(item =>
    ["Aadhaar Card", "Driving License", "Pan Card", "Passport"]
        .some(sType => item.DocumentType?.includes(sType))
);

      // Check whether document exists
      const bDocumentExists =
        oDocResult &&
        oDocResult.length > 0 &&
        oDocResult[0].File &&
        oDocResult[0].File.length > 0;

      // If document does NOT exist
      if (!bDocumentExists) {
        aMissingMemberIDs.push(aMemberIDs[0]);
      }

    // If any MemberID is missing document
    if (aMissingMemberIDs.length > 0) {

      // Send document upload email
      if (CustomerEmail) {
        try {
          req.body = {
            CustomerEmail,
            CustomerName,
            UserID,
            BookingID,

            // Send only missing Member IDs
            MemberID: aMissingMemberIDs.join(","),

            BranchName,
            STDCode,
            MobileNo,
            AdminEmail,
            StartDate:formatDate(StartDate),
            EndDate:formatDate(EndDate),
            BookingDate:formatDate(EndDate),
            BedType
          };

          await documentUploadEmail(req, res, next);

        } catch (emailError) {
          console.error("Email sending failed:", emailError);
        }
      }

      return res.status(400).send({
        success: false,
        document: false,
        missingMemberIDs: aMissingMemberIDs,
        message:
          "Documents are missing for one or more members. Please upload the required documents to assign the room."
      });
    }

    // All members have documents
    return res.status(200).send({
      success: true,
      document: true,
      missingMemberIDs: [],
      message: "All required documents are available."
    });

  } catch (error) {
    console.error("Dcoumentcheck Error:", error);

    return res.status(500).send({
      success: false,
      message: "Internal server error",
      error: error.message
    });
  }
}

async function putHM_Bookingdeposit(req, res, next) {
  try {
    const {
      Status,
      RoomNo,
      CustomerName,
      DepositAmount,
      DepositCurrency,
      DepositDate,
      DepositMode,
      DepositTransactionID,
      DepositTakenBy,
      BranchCode,
      UserID,
      CustomerEmail,
      MemberID
    } = req.body.data;

    const BranchName = req.body.data.BranchName;
    const STDCode = req.body.data.STDCode;
    const LoginName = req.body.data.LoginName;
    var PreviousRoomNo=req.body.data.PreviousRoomNo


    const MobileNo = req.body.data.MobileNo;
    const AdminEmail = req.body.data.AdminEmail;



    delete req.body.data.BranchName
    delete req.body.data.STDCode
    delete req.body.data.PreviousRoomNo

    delete req.body.data.MobileNo
    delete req.body.data.AdminEmail
    delete req.body.data.LoginName

    const { BookingID, flag } = req.body.filters;

    if (!BookingID) {
      return res.status(400).send({
        success: false,
        message: "BookingID is required",
      });
    }

    if (!MemberID) {
      return res.status(400).send({
        success: false,
        message: "MemberID is required for document validation",
      });
    }

    // Split all Member IDs
    const aMemberIDs = String(MemberID).split(",").map(id => id.trim()).filter(Boolean);

   let bDocumentExists = false;

for (const sMemberID of aMemberIDs) {

    req.body = {
        tableName: "HM_CustomerDocument",
        filters: {
            MemberID: sMemberID
        }
    };

    const oDocResult = await CommonReadCall(req, res, next);

    if (oDocResult && oDocResult.length > 0 && oDocResult[0].File && oDocResult[0].File.length > 0) {
        bDocumentExists = true;
        break; // One member has a document, no need to check others
    }
}

    // If any member document missing
    if (!bDocumentExists) {

      if (CustomerEmail) {
        try {
          req.body = {
            CustomerEmail,
            CustomerName,
            UserID,
            BookingID,
            MemberID,
            BranchName,
            STDCode,
            MobileNo,
            AdminEmail
          };

          await documentUploadEmail(req, res, next);

        } catch (emailError) {
          console.error("Email sending failed:", emailError);
        }
      }

      return res.status(400).send({
        success: false,
        document: false,
        message:
          `Documents are missing for one or more members. Please upload the required documents to assign the room.`,
      });
    }

    req.body = {
      tableName: "HM_Booking",
      data: {
        Status,
        RoomNo,
      },
      filters: {
        BookingID,
      },
    };

    await CommonUpdateCall(req, res, next);

    if (flag !== "True") {
      req.body = {
        tableName: "HM_Deposit",
        data: {
          DepositID: randomUUID(),
          BookingID,
          CustomerName,
          DepositAmount,
          DepositCurrency,
          DepositDate,
          DepositMode,
          DepositTransactionID,
          DepositTakenBy,
          BranchCode,
        },
      };

      await CommonCreateCall(req, res, next);

       req.body.tableName = "HM_BookingHistory";
           req.body.data={
            ID:randomUUID(),
            BookingID: BookingID|| "",
            Date: new Date().toISOString(),
            Comment: `${DepositAmount} ${DepositCurrency} deposited successfully.`,
            Name: LoginName || "",
            Status: "Deposited" || "",
           }
          await CommonCreateCall(req, res, next);
    }else if(!PreviousRoomNo){
        req.body.tableName = "HM_BookingHistory";
           req.body.data={
            ID:randomUUID(),
            BookingID: BookingID|| "",
            Date: new Date().toISOString(),
            Comment: "Deposit not collected for this booking.",
            Name: LoginName || "",
            Status: "Deposit Unpaid" || "",
           }
          await CommonCreateCall(req, res, next);
    }
    
        req.body.tableName = "HM_BookingHistory";
           req.body.data={
            ID:randomUUID(),
            BookingID: BookingID|| "",
            Date: new Date().toISOString(),
            Comment: `Room No ${RoomNo} is Assigned`,
            Name: LoginName || "",
            Status: Status || "",
           }
           if(PreviousRoomNo){
            req.body.data.Comment=`Room No Change From  ${PreviousRoomNo} to ${RoomNo}`
           }else{
            req.body.data.Comment=`Room No ${RoomNo} is Assigned`
           }
          await CommonCreateCall(req, res, next);

    res.status(200).send({
      success: true,
      message:
        flag === "True"
          ? "Booking updated successfully"
          : "Booking updated and Deposit created successfully!",
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: error.message || "Technical error, please contact administrator",
    });
  }
}

async function documentUploadEmail(req, res, next) {
  try {
    req.body.tableName = "EmailContent";
    req.body.filters = { Type: "UploadDocument" };

    const emailContentData = await CommonReadCall(req, res, next);

    if (!emailContentData || emailContentData.length === 0) {
      return res.status(404).send({
        success: false,
        message: "Email content not found",
      });
    }

    const emailContent = emailContentData[0];

    const from = emailContent.FormEmailId;
    const fromName = emailContent.FormName;

    const to = [req.body.CustomerEmail];
    const toName = req.body.CustomerName;

    const subject = emailContent.Subject;

    const encodedBookingID = Buffer.from(String(req.body.BookingID)).toString("base64");
    const encodedMemberID  = Buffer.from(String(req.body.MemberID)).toString("base64");

    let body = emailContent.Body;

    body = body
      .replaceAll("<BookingID>", req.body.BookingID || "")
      .replaceAll("<BranchName>", req.body.BranchName || "")
      .replaceAll("<CustomerName>", req.body.CustomerName || "Customer")
      .replaceAll("<StartDate>", req.body.StartDate || "")
      .replaceAll("<EndDate>", req.body.EndDate || "")
      .replaceAll("<BookingDate>", req.body.BookingDate || "")
      .replaceAll("<BedType>", req.body.BedType || "")
      .replaceAll("<STDCode>", req.body.STDCode || "")
      .replaceAll("<MobileNo>", req.body.MobileNo || "")
      .replaceAll("<AdminEmail>", req.body.AdminEmail || "")
      .replaceAll("<EncodedMemberID>", encodedMemberID)
      .replaceAll("<EncodedBookingID>", encodedBookingID);

    const CC = emailContent.CCEmailId ? emailContent.CCEmailId.split(",") : [];
    const replyTo = emailContent.ReplyToEmailId;

    await CommonSendEmail(
      req,
      from,
      fromName,
      to,
      toName,
      subject,
      body,
      CC,
      replyTo,
    );
  } catch (error) {
    return res
      .status(500)
      .send({ success: false, message: "Internal server error" });
  }
}

async function HM_GetCurrentMonthBarChart(req, res, next) {
    try {
        req.body.filters = {};
        req.body.tableName = "HM_Booking";

        if (req.query.StartDate && req.query.EndDate) {
            req.body.filters.BookingDate = [
                req.query.StartDate,
                req.query.EndDate
            ];
        }

        if (req.query.BranchCode) {
            req.body.filters.BranchCode = req.query.BranchCode.split(",");
        }

        const bookingData = await CommonReadWithFilters(req, res, next);

        var results = [];

        var StartDate = new Date(req.query.StartDate);
        var EndDate = new Date(req.query.EndDate);

        StartDate.setHours(0, 0, 0, 0);
        EndDate.setHours(0, 0, 0, 0);

        for (
            let currentDate = new Date(StartDate);
            currentDate <= EndDate;
            currentDate.setDate(currentDate.getDate() + 1)
        ) {
            var day = currentDate.getDate().toString().padStart(2, "0");
            var monthFormatted = (currentDate.getMonth() + 1).toString().padStart(2, "0");
            var year = currentDate.getFullYear();

            var formattedDate = `${day}/${monthFormatted}/${year}`;

            var count = bookingData.filter((book) => {
                var bookDate = new Date(book.BookingDate);

                return (
                    bookDate.getFullYear() === currentDate.getFullYear() &&
                    bookDate.getMonth() === currentDate.getMonth() &&
                    bookDate.getDate() === currentDate.getDate()
                );
            }).length;

            // Push only dates having bookings
            if (count > 0) {
                results.push({
                    Date: formattedDate,
                    Count: count
                });
            }
        }

        res.send({
            success: true,
            results
        });

    } catch (error) {
        console.error("HM_GetCurrentMonthBarChart Error:", error);

        res.status(500).json({
            error: "Technical error please connect to administrator"
        });
    }
}

async function HM_GetCurrentYearStatusBarChart(req, res, next) {
  try {
    req.body.filters = {};
    req.body.tableName = "HM_Booking";
    if (req.query.StartDate && req.query.EndDate) {
      req.body.filters.BookingDate = [req.query.StartDate, req.query.EndDate];
    }
    if (req.query.BranchCode)
      req.body.filters.BranchCode = req.query.BranchCode.split(",");
    const bookingData = await CommonReadWithFilters(req, res, next);
    const results = [
      {
        Count: bookingData.filter((book) => book.Status === "New").length,
        Status: "New",
      },
      {
        Count: bookingData.filter((book) => book.Status === "Confirmed").length,
        Status: "Confirmed",
      },
      {
        Count: bookingData.filter((book) => book.Status === "Rejected").length,
        Status: "Rejected",
      },
      {
        Count: bookingData.filter((book) => book.Status === "Assigned").length,
        Status: "Assigned",
      },
      {
        Count: bookingData.filter((book) => book.Status === "Completed").length,
        Status: "Completed",
      },
      {
        Count: bookingData.filter((book) => book.Status === "Cancelled").length,
        Status: "Cancelled",
      },
    ];
    res.status(200).json(results);
  } catch (error) {
    res.status(500).json({
      error: "Technical error please connect to administrator",
    });
  }
}

async function HM_GetCurrentYearBarChart(req, res, next) {
  try {
    req.body.filters = {};
    req.body.tableName = "HM_Booking";

    if (req.query.StartDate && req.query.EndDate) {
      req.body.filters.BookingDate = [req.query.StartDate, req.query.EndDate];
    }
    if (req.query.BranchCode)
      req.body.filters.BranchCode = req.query.BranchCode.split(",");
    var StartDate = new Date(req.body.StartDate);
    const bookingData = await CommonReadWithFilters(req, res, next);

    // Month names
    const months = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];

    // Initialize count object with 0
    let monthCounts = {};
    months.forEach((m) => (monthCounts[m] = 0));

    // Loop booking data
    bookingData.forEach((item) => {
      if (item.BookingDate) {
        const date = new Date(item.BookingDate);
        const monthIndex = date.getMonth(); // 0-11
        const monthName = months[monthIndex];
        monthCounts[monthName]++;
      }
    });

    // Convert to array format if needed
    const result = months.map((m) => ({
      month: m,
      count: monthCounts[m],
    }));

    return res.status(200).json(result);
  } catch (error) {
    res.status(500).json({
      error: "Technical error please connect to administrator",
    });
  }
}

async function HM_GetCurrentYearPaymentTypeBarChart(req, res, next) {
  try {
    req.body.filters = {};
    req.body.tableName = "HM_Booking";
    if (req.query.StartDate && req.query.EndDate) {
      req.body.filters.BookingDate = [req.query.StartDate, req.query.EndDate];
    }
    if (req.query.BranchCode)
      req.body.filters.BranchCode = req.query.BranchCode.split(",");
    const bookingData = await CommonReadWithFilters(req, res, next);
    const results = [
      {
        Count: bookingData.filter((book) => book.PaymentType === "Per Day")
          .length,
        Status: "Per Day",
      },
      {
        Count: bookingData.filter((book) => book.PaymentType === "Per Month")
          .length,
        Status: "Per Month",
      },
      {
        Count: bookingData.filter((book) => book.PaymentType === "Per Year")
          .length,
        Status: "Per Year",
      },
    ];
    res.status(200).json(results);
  } catch (error) {
    res.status(500).json({
      error: "Technical error please connect to administrator",
    });
  }
}

async function HM_EnquiryEmail(req, res, next) {
  try {
    req.body.tableName = "EmailContent";
    req.body.filters = { Type: "HM_Enquiry" };

    const emailContentData = await CommonReadCall(req, res, next);

    if (!emailContentData || emailContentData.length === 0)
      return res
        .status(404)
        .send({ success: false, message: "Email content not found" });

    const emailContent = emailContentData[0];

    const from = emailContent.FormEmailId;
    const fromName = emailContent.FormName;
    const to = [req.body.data.BranchCreatedEmailID];
    const toName = "";
    const CC = emailContent.CCEmailId ? emailContent.CCEmailId.split(",") : [];
    const replyTo = emailContent.ReplyToEmailId || "";

    let subject = emailContent.Subject;
    subject = subject.replaceAll(
      "<BranchName>",
      req.body.data.BranchName || "",
    );

    let body = emailContent.Body;

    body = body
      .replaceAll("<BranchName>", req.body.data.BranchName || "")
      .replaceAll("<CustomerName>", req.body.data.CustomerName || "")
      .replaceAll("<CustomerEmail>", req.body.data.CustomerEmail || "")
      .replaceAll("<CustomerPhone>", req.body.data.CustomerPhone || "")
      .replaceAll("<RoomType>", req.body.data.RoomType || "")
      .replaceAll("<CustomerComment>", req.body.data.CustomerComment || "");

    await CommonSendEmail(
      req,
      from,
      fromName,
      to,
      toName,
      subject,
      body,
      CC,
      replyTo,
    );

    return res.status(200).send({
      success: true,
      message: "Enquiry email sent successfully",
    });
  } catch (error) {
    return res
      .status(500)
      .send({ success: false, message: "Internal server error" });
  }
}

async function HM_BookingCustomerReadCall(req, res, next) {
  try {
    req.body.filters = {};
    if (req.query.BranchCode) {
      req.body.filters.BranchCode = req.query.BranchCode.split(",");
    }

    req.body.tableName = "HM_Booking";
    const HM_Booking = await CommonReadWithFilters(req, res, next);
    const bookingData = HM_Booking?.value || HM_Booking || [];

    req.body.filters = {};
    req.body.tableName = "HM_Customer";

    const HM_Customer = await CommonReadWithFilters(req, res, next);
    const customerData = HM_Customer?.value || HM_Customer || [];

    const customerMap = {};
    customerData.forEach((cust) => {
      customerMap[String(cust.BookingID)] = {
        CustomerName: cust.CustomerName,
        CustomerEmail: cust.CustomerEmail,
        UserID: cust.UserID,
      };
    });

    const commentData = bookingData.map((book) => ({
      Status: book.Status,
      BookingID: book.BookingID,
      CustomerName: customerMap[String(book.BookingID)]?.CustomerName || null,
      CustomerEmail: customerMap[String(book.BookingID)]?.CustomerEmail || null,
      RoomNo: book.RoomNo,
      BranchCode: book.BranchCode,
      BedType: book.BedType,
      Currency: book.Currency,
      UserID: customerMap[String(book.BookingID)]?.UserID || null,
    }));

    res.send({ success: true, commentData });
  } catch (error) {
    res.status(500).send({
      success: false,
      message:
        error?.message || "Technical error, please contact the administrator",
    });
  }
}

async function CustomerAndPayment(req, res, next) {
  try {
    req.body.filters = {};

    if (req.query.UserID) req.body.filters.UserID = req.query.UserID;

    /* -------------------- Booking Data -------------------- */
    req.body.tableName = "HM_Booking";
    const BookingData = await CommonReadCall(req, res, next);

    if (!BookingData || BookingData.length === 0) {
      return res.send({
        success: true,
        BookingData: [],
      });
    }

    const aBookingIDs = BookingData.map((b) => b.BookingID);
    const aCustomerIDs = [
      ...new Set(BookingData.map((b) => b.BookingID).filter(Boolean)),
    ];

    /* -------------------- Facility Data -------------------- */
    req.body.tableName = "HM_BookingFacilityItems";
    req.body.filters = {};

    const FacilityData = await CommonReadCall(req, res, next);

    const oFacilityPriceMap = {};

    FacilityData.forEach((item) => {
      if (aBookingIDs.includes(item.BookingID)) {
        oFacilityPriceMap[item.BookingID] =
          (oFacilityPriceMap[item.BookingID] || 0) +
          Number(item.FacilitiPrice || 0);
      }
    });

    /* -------------------- Customer Data -------------------- */
    req.body.tableName = "HM_Customer";
    req.body.filters = {}; // fetch all customers once

    const CustomerData = await CommonReadCall(req, res, next);

    // Map Customer by BookingID
    const oCustomerMap = {};
    CustomerData.forEach((c) => {
      if (aCustomerIDs.includes(c.BookingID)) {
        oCustomerMap[c.BookingID] = {
          CustomerName: c.CustomerName,
          Salutation: c.Salutation,
        };
      }
    });

    /* -------------------- Enrich Booking Data -------------------- */
    const EnrichedBookingData = BookingData.map((b) => ({
      ...b,
      CustomerName: oCustomerMap[b.BookingID]?.CustomerName || "",
      Salutation: oCustomerMap[b.BookingID]?.Salutation || "",
      FacilityPrice: oFacilityPriceMap[b.BookingID] || 0,
    }));

    /* -------------------- Final Response -------------------- */
    res.send({
      success: true,
      BookingData: EnrichedBookingData,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message:
        error?.message || "Technical error, please contact the administrator",
    });
  }
}

exports.HM_Booking = {
  getHM_Booking,
  postHM_Booking,
  putHM_Booking,
  deleteHM_Booking,
  CustomerAndPayment,
  BookingBedTypeRoomReadCall,
  HM_RoomsReadCall,
  HM_CustomerReadCall,
  putHM_Bookingdeposit,
  HM_GetCurrentMonthBarChart,
  HM_GetCurrentYearStatusBarChart,
  HM_GetCurrentYearBarChart,
  HM_GetCurrentYearPaymentTypeBarChart,
  HM_EnquiryEmail,
  HM_BookingCustomerReadCall,
  Documentcheck,
  getHM_BookingHistory,
  postHM_Health,
  getHM_RaiseComplaint,
  postHM_Travel
};
