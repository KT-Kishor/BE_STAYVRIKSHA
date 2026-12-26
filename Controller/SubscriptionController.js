const { randomUUID } = require("crypto");

const {
    CommonCreateCall,
    CommonUpdateCall,
    CommonDeleteCall,
    CommonReadWithFilters,
    CommonReadCall,
    CommonSendEmail,
    CommounMultipalUpdate,
    CommonDeleteCallWithMutiple
} = require("./CommonController");


// =============================
// PACKAGE CRUD
// =============================

async function getPackage(req, res, next) {
    try {
        req.body.tableName = "Package";
        req.body.filters = {};

        if (req.query.PackageID) req.body.filters.PackageID = req.query.PackageID;
        if (req.query.PackageName) req.body.filters.PackageName = req.query.PackageName;
        if (req.query.IsActive) req.body.filters.IsActive = req.query.IsActive;

        req.body.sort = {
            PackagePriority: "asc"
        };

        const data = await CommonReadWithFilters(req, res, next);

        res.send({ success: true, data });

    } catch (error) {
        res.status(500).send({ success: false, message: error.message });
    }
}
async function SubscriptionHistory(req, res, next) {
    try {
        req.body.tableName = "HM_SubscriptionHistory";
        req.body.filters = {};

        if (req.query.VendorEmail) req.body.filters.VendorEmail = req.query.VendorEmail;
        if (req.query.Status) req.body.filters.Status = req.query.Status;

        if (req.query.PackageName) req.body.filters.PackageName = req.query.PackageName;
          if (req.query.StartDate && req.query.EndDate) {
                req.body.filters.DateTime = [
                        req.query.StartDate + " 00:00:00",
                        req.query.EndDate + " 23:59:59"
                  ];
          }

        const data = await CommonReadWithFilters(req, res, next);

        res.send({ success: true, data });

    } catch (error) {
        res.status(500).send({ success: false, message: error.message });
    }
}

async function postPackage(req, res, next) {
    try {
        req.body.tableName = "Package";
        req.body.data.PackageID = randomUUID()

        await CommonCreateCall(req, res, next);

        res.send({ success: true, message: "Package created successfully" });
    } catch (error) {
        res.status(500).send({ success: false, message: error.message });
    }
}

async function putPackage(req, res, next) {
    try {
        req.body.tableName = "Package";
        await CommonUpdateCall(req, res, next);
        res.send({ success: true, message: "Package updated successfully" });
    } catch (error) {
        res.status(500).send({ success: false, message: error.message });
    }
}

async function deletePackage(req, res, next) {
    try {
        req.body.tableName = "Package";
        const data = await CommonDeleteCall(req, res, next);
        res.send({ success: true, data });
    } catch (error) {
        res.status(500).send({ success: false, message: error.message });
    }
}


// =============================
// SUBSCRIPTION CRUD
// =============================

async function getSubscription(req, res, next) {
    try {

        req.body.tableName = "Subscription";
        req.body.filters = {};

        if (req.query.SubscriptionID) req.body.filters.SubscriptionID = req.query.SubscriptionID;
        if (req.query.UserID) req.body.filters.UserID = req.query.UserID;
        if (req.query.PackageID) req.body.filters.PackageID = req.query.PackageID;
        if (req.query.SubscriptionStatus) req.body.filters.SubscriptionStatus = req.query.SubscriptionStatus;

        const data = await CommonReadWithFilters(req, res, next);

        res.send({ success: true, data });
    } catch (error) {
        res.status(500).send({ success: false, message: error.message });
    }
}

const ALLOWED_PACKAGES = new Set([
    "Package1", "Package2", "Package3", "Package4", "Package5",
    "Package6", "Package7", "Package8", "Package9", "Package10"
]);

async function getSubscriptionBookNow(req, res, next) {
    try {
        const emailId = req.query.EmailID;

        if (!emailId) {
            return res.status(400).send({
                success: false,
                message: "EmailID is required"
            });
        }

        // 1. Get user's subscription package
        req.body.tableName = "HM_Login";
        req.body.filters = { EmailID: emailId };

        const userResult = await CommonReadWithFilters(req, res, next);
        const userRecord = Array.isArray(userResult)
            ? userResult[0]
            : userResult;

        const packageCol = userRecord?.Subscription_Role;

        if (!packageCol || !ALLOWED_PACKAGES.has(packageCol)) {
            return res.status(404).send({
                success: false,
                message: "Valid Subscription_Role package not found for user"
            });
        }

        // 2. Fetch only Manage Booking application
        req.body.tableName = "Package_Feature_Comparison";
        req.body.filters = {
            Application: "Manage Booking"
        };

        const featuresResult = await CommonReadWithFilters(req, res, next);

        const rows = Array.isArray(featuresResult)
            ? featuresResult
            : [];

        // 3. Check package access
        const feature = rows.find(
            row => row.Application === "Manage Booking"
        );

        const isManageBookingEnabled =
            Number(feature?.[packageCol]) === 1;

        // 4. Return boolean
        return res.send({
            success: true,
            package: packageCol,
            BookNowvisible: isManageBookingEnabled
        });

    } catch (error) {
        return res.status(500).send({
            success: false,
            message: error.message
        });
    }
}



function getSubscriptionPrefix(UserName) {

    if (!UserName || !UserName.trim()) {
        return "CU";
    }

    const aWords = UserName.trim().split(/\s+/).filter(Boolean);

    if (aWords.length === 1) {
        return aWords[0].substring(0, 2).toUpperCase();
    }

    return (
        aWords[0].charAt(0) +
        aWords[1].charAt(0)
    ).toUpperCase();
}


async function postSubscription(req, res, next) {

    try {

        // Keep original request data
        const oData = { ...req.body.data };

        const UserName = oData.UserName || "Customer";
        const PackageName = oData.PackageName;
        const EmailID = oData.EmailID;
        const Update = oData.Update;
        const LoginRole = oData.LoginRole;
        const UserID = oData.UserID;
        const mobileNo = oData.mobileNo;
        const TrialDays = oData.TrialDays;
        const IsTrial = oData.IsTrial;
        const StartDate = oData.StartDate;
        const EndDate = oData.EndDate;
        const SubscriptionStatus = oData.SubscriptionStatus;
        const PaymentStatus = oData.PaymentStatus;


        // Step 1: Generate username prefix
        const UserPrefix = getSubscriptionPrefix(UserName);

        // Step 2: Generate financial year
        const today = new Date();

        const startYear = today.getMonth() >= 3
            ? today.getFullYear()
            : today.getFullYear() - 1;

        const endYear = String(startYear + 1).slice(-2);

        const FinancialYear = `${startYear}/${endYear}`;

        // Step 3: Prepare subscription prefix
        const SubscriptionPrefix =
            `SUB_${UserPrefix}_${FinancialYear}-`;

        // Step 4: Read existing subscriptions
      
            req.body.tableName = "Subscription";
        req.body.filters = {};

        const readResult = await CommonReadCall(req, res, next);

        // Adjust this extraction if your CommonReadCall
        // returns records under a different property.
        const aSubscriptions =
            Array.isArray(readResult) ? readResult :
            Array.isArray(readResult?.data) ? readResult.data :
            Array.isArray(readResult?.Data) ? readResult.Data :
            Array.isArray(readResult?.rows) ? readResult.rows :
            [];

        // Step 5: Find the highest existing sequence
        let maxNumber = 0;

        aSubscriptions.forEach(oSubscription => {

            const sID = oSubscription.SubscriptionID;

            if (!sID || !sID.startsWith(SubscriptionPrefix)) {
                return;
            }

            const sNumber = sID.substring(SubscriptionPrefix.length);

            if (/^\d+$/.test(sNumber)) {

                const iNumber = parseInt(sNumber, 10);

                if (iNumber > maxNumber) {
                    maxNumber = iNumber;
                }
            }
        });

        // Step 6: Generate next Subscription ID
        const nextNumber = String(maxNumber + 1).padStart(4, "0");

        const SubscriptionID =
            `${SubscriptionPrefix}${nextNumber}`;

        // Step 7: Prepare subscription data
        const subscriptionData = { ...oData };

        subscriptionData.SubscriptionID  = SubscriptionID;

        delete subscriptionData.EmailID;
        delete subscriptionData.Update;
        delete subscriptionData.LoginRole;
        delete subscriptionData.mobileNo;
        delete subscriptionData.TrialDays;

        // Step 8: Create subscription
        req.body = {
            tableName: "Subscription",
            data: subscriptionData
        };

        await CommonCreateCall(req, res, next);

        // Step 9: Create subscription history
        const HistoryPayload = {
            ID: randomUUID(),
            SubscriptionID: SubscriptionID,
            VendorName: UserName,
            PackageName: PackageName,
            VendorEmail: EmailID,
            DateTime: new Date()
        };

        if (IsTrial === 1) {

            HistoryPayload.Status = "Free Trial";

            HistoryPayload.Comment =
                `Vendor started a free trial subscription for the ${PackageName}`;

        } else if (!Update) {

            HistoryPayload.Status = "Subscribed";

            HistoryPayload.Comment =
                `Vendor subscribed to the ${PackageName}`;

        } else {

            HistoryPayload.Status = "Upgraded";

            HistoryPayload.Comment =
                `Vendor upgraded their subscription to the ${PackageName}`;
        }

        req.body = {
            tableName: "HM_SubscriptionHistory",
            data: HistoryPayload
        };
        if(PaymentStatus==="Pending"){
        await CommonCreateCall(req, res, next);

        }

        // Step 10: Send trial email
        if (IsTrial === 1) {

            req.body = {
                UserName: UserName,
                StartDate: StartDate,
                EndDate: EndDate,
                PackageName: PackageName,
                SubscriptionStatus: SubscriptionStatus,
                EmailID: EmailID,
                Update: Update,
                mobileNo: mobileNo,
                TrialDays: TrialDays
            };

            await SubscriptionTrailEmail(req, res, next);
        }

        // Step 11: Update login subscription role
        req.body = {
            tableName: "HM_Login",
            filters: {
                UserID: UserID
            },
            data: {
                Subscription_Role: LoginRole
            }
        };

        await CommonUpdateCall(req, res, next);

        // Step 12: Response
        return res.send({
            success: true,
            message: "Subscription created successfully",
            SubscriptionID: SubscriptionID
        });

    } catch (error) {

        console.error("Subscription creation error:", error);

        return res.status(500).send({
            success: false,
            message: error.message
        });
    }
}

async function SubscriptionTrailEmail(req, res, next) {
    try {
        req.body.tableName = "EmailContent";

        req.body.filters = { Type: "HM_FreeSubscription" };

        var emailContentData = await CommonReadCall(req, res, next);
        if (!emailContentData || emailContentData.length === 0) {
            return res
                .status(404)
                .send({ success: false, message: "Email content not found" });
        }

        var emailContent = emailContentData[0];

        const from = emailContent.FormEmailId;
        const fromName = emailContent.FormName;

        const to = [req.body.EmailID];
        const toName = req.body.UserName;
        let subject = emailContent.Subject;

        subject = subject.replaceAll(
            "<Message>",
            req.body.Update ? "Upgraded" : "Activated"
        );



        let attachments = [];


        // Ensure replacements are applied
        let body = emailContent.Body;

        body = body
            .replaceAll("<UserName>", req.body.UserName)
            .replaceAll("<StartDate>", formatDate(req.body.StartDate))
            .replaceAll("<EndDate>", formatDate(req.body.EndDate))
            .replaceAll("<TrialDays>", req.body.TrialDays)
            .replaceAll("<Message>", req.body.Update ? "Upgraded" : "Activated")
            .replaceAll("<PackageName>", req.body.PackageName)
            .replaceAll("<SubscriptionStatus>", req.body.SubscriptionStatus)
            .replaceAll("<EmailID>", req.body.EmailID)
            .replaceAll("<mobileNo>", req.body.mobileNo)


        const CC = emailContent.CCEmailId ? emailContent.CCEmailId.split(",") : [];
        const replyTo = emailContent.ReplyToEmailId;

        await CommonSendEmail(req, from, fromName, to, toName, subject, body, CC, replyTo, attachments);
    }
    catch (error) {
        return res.status(500).send({ success: false, message: "Internal server error" });
    }
}

async function putSubscription(req, res, next) {
    try {
        req.body.tableName = "Subscription";
        var PackageName = req.body.data.PackageName;
        var EmailID = req.body.data.EmailID;
        var Update = req.body.data.Update;
        var LoginRole = req.body.data.LoginRole;
        var UserID = req.body.data.UserID;
        var mobileNo = req.body.data.mobileNo;
        var TrialDays = req.body.data.TrialDays;
        var SubscriptionStatus=req.body.data.SubscriptionStatus
        var EndDate=req.body.data.EndDate
        var StartDate=req.body.data.StartDate
        var PaymentStatus=req.body.data.PaymentStatus
        var IsTrial=req.body.data.IsTrial
        var SubscriptionID=req.body.data.SubscriptionID
        var oldPackageName=req.body.data.oldPackageName
        var UDstatus=req.body.data.UDstatus







        delete req.body.data.EmailID;
        delete req.body.data.UDstatus;
        delete req.body.data.Update;
        
        delete req.body.data.LoginRole;
        delete req.body.data.mobileNo;
        delete req.body.data.TrialDays;
        delete req.body.data.oldPackageName

        await CommonUpdateCall(req, res, next);

        const HistoryPayload = {
            ID: randomUUID(),
            VendorName: req.body.data.UserName || "Customer",
            PackageName: PackageName,
            VendorEmail: EmailID,
            DateTime: new Date(),
            SubscriptionID:SubscriptionID
        };
        
      

        if (IsTrial === 1) {
            HistoryPayload.Status = "Free Trial";
            HistoryPayload.Comment = `Subscription upgraded from ${oldPackageName} to ${PackageName}.`;
        } else if (IsTrial === 0 && UDstatus==="Downgraded") {
            HistoryPayload.Status = "Downgraded";
            HistoryPayload.Comment = `Subscription Downgraded from ${oldPackageName} to ${PackageName}.`;
            const emailPayload = {
                UserName: req.body.data.UserName || "Customer",
                StartDate: StartDate,
                EndDate: EndDate,
                PackageName: PackageName,
                SubscriptionStatus: SubscriptionStatus,
                EmailID: EmailID,
                Update: Update,
                mobileNo: mobileNo,
                TrialDays: TrialDays

            };

            req.body = emailPayload;
            await SubscriptionDowngradeEmail(req, res, next);
        }else if(IsTrial === 0 && UDstatus==="Upgraded"){
                 HistoryPayload.Status = "Upgraded";
            HistoryPayload.Comment = `Subscription Upgraded from ${oldPackageName} to ${PackageName}.`;
            const emailPayload = {
                UserName: req.body.data.UserName || "Customer",
                StartDate: StartDate,
                EndDate: EndDate,
                PackageName: PackageName,
                SubscriptionStatus: SubscriptionStatus,
                EmailID: EmailID,
                Update: Update,
                mobileNo: mobileNo,
                TrialDays: TrialDays

            };

            req.body = emailPayload;
            await SubscriptionDowngradeEmail(req, res, next);
        }
         else {
            HistoryPayload.Status = "Upgraded";
            HistoryPayload.Comment = `Subscription upgraded from ${oldPackageName} to ${PackageName}.`;
        }
      
        req.body = {
            tableName: "HM_SubscriptionHistory",
            data: HistoryPayload
        };

        if(PaymentStatus==="Pending" || IsTrial === 1){
          await CommonCreateCall(req, res, next);
        }

        if (IsTrial === 1) {
            const emailPayload = {
                UserName: req.body.data.UserName || "Customer",
                StartDate: StartDate,
                EndDate: EndDate,
                PackageName: PackageName,
                SubscriptionStatus: SubscriptionStatus,
                EmailID: EmailID,
                Update: Update,
                mobileNo: mobileNo,
                TrialDays: TrialDays

            };

            req.body = emailPayload;
            await SubscriptionTrailEmail(req, res, next);
        }
        req.body.tableName = "HM_Login";

        req.body.filters = { UserID: UserID };

        req.body.data = { Subscription_Role: LoginRole };

        await CommonUpdateCall(req, res, next);


        res.send({ success: true, message: "Subscription updated successfully" });

    } catch (error) {
        res.status(500).send({ success: false, message: error.message });
    }
}

async function SubscriptionInvoiceEmail(req, res, next) {
    try {
        req.body.tableName = "EmailContent";
        req.body.filters = { Type: "HM_SubInvoice" };

        var emailContentData = await CommonReadCall(req, res, next);

        if (!emailContentData || emailContentData.length === 0) {
            return res.status(404).send({
                success: false,
                message: "Email content not found"
            });
        }

        var emailContent = emailContentData[0];

        const from = emailContent.FormEmailId;
        const fromName = emailContent.FormName;

        const to = [req.body.EmailID];
        const toName = req.body.UserName;
       let subject = emailContent.Subject;

subject = subject.replaceAll("<InvoiceNo>", req.body.InvoiceNo || "");

    const encodedInvoiceNo = Buffer.from(String(req.body.InvoiceNo)).toString("base64");



        let attachments = [];

        if (req.body.pdfAttachment.content) {
            attachments.push({
                filename: req.body.pdfAttachment.fileName || "Invoice.pdf",
                content: Buffer.from(req.body.pdfAttachment.content, "base64"),
                contentType: req.body.pdfAttachment.mimeType || "application/pdf"
            });
        }

        let body = emailContent.Body;

        body = body
            .replaceAll("<UserName>", req.body.UserName || "")
            .replaceAll("<UserID>", req.body.UserID || "")
            .replaceAll("<from>", "Invoice")
            .replaceAll("<StartDate>", req.body.StartDate || "")
            .replaceAll("<EndDate>", req.body.EndDate || "")
            .replaceAll("<InvoiceNo>", req.body.InvoiceNo || "")
            .replaceAll("<encodedInvoiceNo>", encodedInvoiceNo || "")
            .replaceAll("<PackageName>", req.body.PackageName || "")
            .replaceAll("<SubscriptionStatus>", req.body.SubscriptionStatus || "")
            .replaceAll("<Amount>", req.body.Amount || "")
            .replaceAll("<SubscriptionID>", req.body.SubscriptionID || "")
            .replaceAll("<PropertyEmail>", req.body.PropertyEmail || "")
            .replaceAll("<PropertyMobileNo>", req.body.PropertyMobileNo || "");

        const CC = emailContent.CCEmailId
            ? emailContent.CCEmailId.split(",")
            : [];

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
            attachments
        );

        return res.status(200).send({
            success: true,
            message: "Subscription invoice email sent successfully"
        });

    } catch (error) {
        console.error("SubscriptionInvoiceEmail Error:", error);

        return res.status(500).send({
            success: false,
            message: "Failed to send subscription invoice email",
            error: error.message
        });
    }
}

async function SubscriptionDowngradeEmail(req, res, next) {
    try {
        req.body.tableName = "EmailContent";

        req.body.filters = { Type: "HM_DowngradeSubscription" };

        var emailContentData = await CommonReadCall(req, res, next);
        if (!emailContentData || emailContentData.length === 0) {
            return res
                .status(404)
                .send({ success: false, message: "Email content not found" });
        }

        var emailContent = emailContentData[0];

        const from = emailContent.FormEmailId;
        const fromName = emailContent.FormName;

        const to = [req.body.EmailID];
        const toName = req.body.UserName;
        let subject = emailContent.Subject;

    

        let attachments = [];


        // Ensure replacements are applied
        let body = emailContent.Body;

        body = body
            .replaceAll("<UserName>", req.body.UserName)
            .replaceAll("<StartDate>", formatDate(req.body.StartDate))
            .replaceAll("<EndDate>", formatDate(req.body.EndDate))
            .replaceAll("<TrialDays>", req.body.TrialDays)
            .replaceAll("<PackageName>", req.body.PackageName)
            .replaceAll("<SubscriptionStatus>", req.body.SubscriptionStatus)
            .replaceAll("<EmailID>", req.body.EmailID)
            .replaceAll("<mobileNo>", req.body.mobileNo)


        const CC = emailContent.CCEmailId ? emailContent.CCEmailId.split(",") : [];
        const replyTo = emailContent.ReplyToEmailId;

        await CommonSendEmail(req, from, fromName, to, toName, subject, body, CC, replyTo, attachments);
    }
    catch (error) {
        return res.status(500).send({ success: false, message: "Internal server error" });
    }
}

async function deleteSubscription(req, res, next) {
    try {
        req.body.tableName = "Subscription";
        const data = await CommonDeleteCall(req, res, next);
        res.send({ success: true, data });
    } catch (error) {
        res.status(500).send({ success: false, message: error.message });
    }
}

// =============================
// PAYMENT CRUD
// =============================

async function getSubscriptionPayment(req, res, next) {
    try {

        req.body.tableName = "Subscription_Payment";
        req.body.filters = {};

        if (req.query.PaymentID) req.body.filters.PaymentID = req.query.PaymentID;
        if (req.query.SubscriptionID) req.body.filters.SubscriptionID = req.query.SubscriptionID;
        if (req.query.PaymentStatus) req.body.filters.PaymentStatus = req.query.PaymentStatus;
        if (req.query.UserID) req.body.filters.UserID = req.query.UserID;
        if (req.query.InvNo) req.body.filters.InvNo = req.query.InvNo;


        if (req.query.StartDate && req.query.EndDate) {
            req.body.filters.PaymentDate = [req.query.StartDate, req.query.EndDate];
        }

        const data = await CommonReadWithFilters(req, res, next);

        res.send({ success: true, data });
    } catch (error) {
        res.status(500).send({ success: false, message: error.message });
    }
}
async function getSubscriptionInvoice(req, res, next) {
    try {

        req.body.tableName = "HM_SubscriptionInvoice";
        req.body.filters = {};

        if (req.query.InvoiceNo) req.body.filters.InvoiceNo = req.query.InvoiceNo;
        if (req.query.SubscriptionID) req.body.filters.SubscriptionID = req.query.SubscriptionID;
        if (req.query.Status) req.body.filters.Status = req.query.Status;
        if (req.query.UserID) req.body.filters.UserID = req.query.UserID;

        if (req.query.StartDate && req.query.EndDate) {
            req.body.filters.InvoiceDate = [
                req.query.StartDate,
                req.query.EndDate
            ];
        }

        const data = await CommonReadWithFilters(req, res, next);

        // Sort InvoiceNo by financial year and sequence (latest first)
        data.sort((a, b) => {
            return b.InvoiceNo.localeCompare(a.InvoiceNo, undefined, {
                numeric: true
            });
        });

        res.send({ success: true, data });

    } catch (error) {
        res.status(500).send({
            success: false,
            message: error.message
        });
    }
}

async function DeleteSubscriptionInvoiceItem(req, res, next) {
    try {

        req.body.tableName = "HM_SubscriptionInvoiceItems";

        req.body.filters = req.body.filters || {};

        if (
            !req.body.filters.ItemID ||
            !req.body.filters.ItemID.length
        ) {
            return res.status(400).send({
                success: false,
                message: "ItemID is required."
            });
        }

        const data = await CommonDeleteCallWithMutiple(req, res, next);

        return res.status(200).send({
            success: true,
            data: data
        });

    } catch (error) {

        return res.status(500).send({
            success: false,
            message: error.message
        });
    }
}

async function getSubscriptionInvoiceDetails(req, res, next) {
    try {

        // 1. Read Invoice Header
        req.body.tableName = "HM_SubscriptionInvoice";
        req.body.filters = {};

        if (req.query.InvoiceNo) {
            req.body.filters.InvoiceNo = req.query.InvoiceNo;
        }

        if (req.query.SubscriptionID) {
            req.body.filters.SubscriptionID = req.query.SubscriptionID;
        }

        if (req.query.Status) {
            req.body.filters.Status = req.query.Status;
        }

        if (req.query.StartDate && req.query.EndDate) {
            req.body.filters.InvoiceDate = [
                req.query.StartDate,
                req.query.EndDate
            ];
        }

        const invoiceData = await CommonReadWithFilters(req, res, next);

        // 2. Read Invoice Items
        req.body.tableName = "HM_SubscriptionInvoiceItems";
        req.body.filters = {};

        if (req.query.InvoiceNo) {
            req.body.filters.InvoiceNo = req.query.InvoiceNo;
        }

        const invoiceItems = await CommonReadWithFilters(req, res, next);

        // 3. Return Response
        res.send({
            success: true,
            data: {
                InvoiceHeader: invoiceData,
                InvoiceItems: invoiceItems
            }
        });

    } catch (error) {
        res.status(500).send({
            success: false,
            message: error.message
        });
    }
}

async function SubscriptionInvoice(req, res, next) {
    try {

        const { InvoiceHeader, InvoiceItems } = req.body;

        if (!InvoiceHeader || !Array.isArray(InvoiceItems) || InvoiceItems.length === 0) {
            return res.status(400).send({
                success: false,
                message: "Invoice header and invoice items are required."
            });
        }

        // 1. Insert Invoice Header
        req.body = {
            tableName: "HM_SubscriptionInvoice",
            data: InvoiceHeader
        };

        await CommonCreateCall(req, res, next);

        // 2. Insert All Invoice Items Together
        req.body = {
            tableName: "HM_SubscriptionInvoiceItems",
            data: InvoiceItems.map(item => ({
                ...item,
                ItemID: randomUUID(),
                InvoiceNo: InvoiceHeader.InvoiceNo
            }))
        };

        await CommonCreateCall(req, res, next);

        return res.send({
            success: true,
            message: "Invoice generated successfully."
        });

    } catch (error) {

        return res.status(error.status || 500).send({
            success: false,
            message: error.message || "Technical error, please contact administrator"
        });

    }
}


async function postSubscriptionPayment(req, res, next) {
    try {
        req.body.tableName = "Subscription_Payment";
        var data = req.body.data;
        var LoginRole = data.LoginRole;
        var UserID = data.UserID;
        var UserName = data.UserName;
        var StartDate = data.StartDate;

        var EndDate = data.EndDate;

        var PackageName = data.PackageName;
        var oldPackageName = data.oldPackageName;


        var SubscriptionStatus = data.SubscriptionStatus;
        var PaymentStatus = data.PaymentStatus;

        var pdfAttachment = data.pdfAttachment;

        var EmailID = data.EmailID;
        var Update = data.Update
        var InvNo = data.InvNo;

        // REMOVE EXTRA FIELDS
        delete data.UserName;
        delete data.oldPackageName;
        delete data.LoginRole;
        delete data.StartDate;
        delete data.pdfAttachment;
        delete data.Update;


        delete data.EndDate;
        delete data.SubscriptionStatus;
        delete data.PackageName;
        delete data.EmailID;

        // SAVE PAYMENT
        data.PaymentID=randomUUID()
        req.body.data = data;

        const PaymentResult = await CommonCreateCall(req, res, next);
        const PaymentID =   req.body.data.PaymentID;

            const HistoryPayload = {
            ID: randomUUID(),
            SubscriptionID:   req.body.data.SubscriptionID,
            VendorName: UserName,
            PackageName: PackageName,
            VendorEmail: EmailID,
            DateTime: new Date(),
            PaymentID :PaymentID
        };

        if (!Update) {

            HistoryPayload.Status = "Subscribed";

            HistoryPayload.Comment =
                `Vendor subscribed to the ${PackageName}`;

        } else {

            HistoryPayload.Status = "Upgraded";
            HistoryPayload.Comment = `Subscription Upgraded from ${oldPackageName} to ${PackageName}.`;
        }

        req.body = {
            tableName: "HM_SubscriptionHistory",
            data: HistoryPayload
        };

        if(PaymentStatus!=="Pending"){
            await CommonCreateCall(req, res, next);
        }
        // UPDATE SUBSCRIPTION
        req.body.tableName = "Subscription";

        req.body.filters = { SubscriptionID: data.SubscriptionID };

        req.body.data = {
            PaymentStatus: data.PaymentStatus,
            SubscriptionStatus: data.PaymentStatus === "Success" ? "Active" : "Pending"
        };

        await CommonUpdateCall(req, res, next);

        // UPDATE USER ROLE
        req.body.tableName = "HM_Login";

        req.body.filters = { UserID: UserID };

        req.body.data = { Subscription_Role: LoginRole };

        await CommonUpdateCall(req, res, next);


        const emailPayload = {
            UserName: UserName || "Customer",
            StartDate: StartDate,
            EndDate: EndDate,
            PackageName: PackageName,
            SubscriptionStatus: SubscriptionStatus,
            EmailID: EmailID,
            pdfAttachment: pdfAttachment,
            Amount: data.Amount,
            Update: Update,
            PaymentDate: data.PaymentDate,
            TransactionID: data.TransactionID,
            InvNo: InvNo
        };

        req.body = emailPayload;
        await SubscriptionEmail(req, res, next, pdfAttachment);

        return res.send({ success: true, message: "Payment saved successfully" });
    } catch (error) {
        return res.status(500).send({ success: false, message: error.message || "Technical error, please contact administrator" });
    }
}
function formatDate(dateString) {
    const date = new Date(dateString);
    if (isNaN(date)) return ""; // return empty if invalid date

    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();

    return `${day}/${month}/${year}`;
}
async function SubscriptionEmail(req, res, next, pdfAttachment) {
    try {
        req.body.tableName = "EmailContent";

        req.body.filters = { Type: "HM_Subscription" };

        var emailContentData = await CommonReadCall(req, res, next);
        if (!emailContentData || emailContentData.length === 0) {
            return res
                .status(404)
                .send({ success: false, message: "Email content not found" });
        }

        var emailContent = emailContentData[0];

        const from = emailContent.FormEmailId;
        const fromName = emailContent.FormName;

        const to = [req.body.EmailID];
        const toName = req.body.UserName;
        let subject = emailContent.Subject;

        subject = subject.replaceAll(
            "<Message>",
            req.body.Update ? "Upgraded" : "Activated"
        );

        let attachments = [];

        if (pdfAttachment) {
            attachments.push({
                filename: pdfAttachment.fileName || "BookingVoucher.pdf",
                content: Buffer.from(pdfAttachment.content.Base64, "base64"),
                contentType: pdfAttachment.mimeType || "application/pdf",
            });
        }

        // Ensure replacements are applied
        let body = emailContent.Body;

        body = body
            .replaceAll("<UserName>", req.body.UserName)
            .replaceAll("<StartDate>", formatDate(req.body.StartDate))
            .replaceAll("<EndDate>", formatDate(req.body.EndDate))
            .replaceAll("<PackageName>", req.body.PackageName)
            .replaceAll("<Message>", req.body.Update ? "Upgraded" : "Activated")
            .replaceAll("<PaymentDate>", formatDate(req.body.PaymentDate))
            .replaceAll("<TransactionID>", req.body.TransactionID)
            .replaceAll("<EmailID>", req.body.EmailID)
            .replaceAll("<InvNo>", req.body.InvNo)
            .replaceAll("<SubscriptionStatus>", req.body.SubscriptionStatus)
            .replaceAll("<Amount>", Number(req.body.Amount).toFixed(2) + " INR");
        const CC = emailContent.CCEmailId ? emailContent.CCEmailId.split(",") : [];
        const replyTo = emailContent.ReplyToEmailId;

        await CommonSendEmail(req, from, fromName, to, toName, subject, body, CC, replyTo, attachments);
    }
    catch (error) {
        return res.status(500).send({ success: false, message: "Internal server error" });
    }
}


async function putSubscriptionPayment(req, res, next) {
    try {
        req.body.tableName = "Subscription_Payment";
        await CommonUpdateCall(req, res, next);
        res.send({ success: true, message: "Payment updated successfully" });
    } catch (error) {
        res.status(500).send({ success: false, message: error.message });
    }
}

async function postSubscriptionInvoicePayment(req, res, next) {
    try {
        const oPaymentData = { ...req.body.data };

        const ReceivedAmount = Number(oPaymentData.RecievedAmount  || 0);
        const CGST = Number(oPaymentData.CGST || 0);
        const SGST = Number(oPaymentData.SGST || 0);

        const IGST = Number(oPaymentData.IGST || 0);
        const SubTotal = Number(oPaymentData.SubTotal || 0);
        const GrandTotal = Number(oPaymentData.GrandTotal || 0);
        const Status = oPaymentData.Status;
        const RefundProcessed = oPaymentData.RefundProcessed;


        delete oPaymentData.RecievedAmount;
        delete oPaymentData.RefundProcessed;

        delete oPaymentData.CGST;
        delete oPaymentData.SGST;
        delete oPaymentData.IGST;

        delete oPaymentData.SubTotal;
        delete oPaymentData.GrandTotal;

        delete oPaymentData.Status;

        






        const InvoiceNo = oPaymentData.InvNo;

        if (!InvoiceNo) {
            return res.status(400).send({
                success: false,
                message: "Invoice number is required"
            });
        }

        if (ReceivedAmount <= 0) {
            return res.status(400).send({
                success: false,
                message: "Received amount must be greater than zero"
            });
        }

        // 1. Create subscription payment record
        req.body.tableName = "Subscription_Payment";
        req.body.data = { ...oPaymentData };


        await CommonCreateCall(req, res, next);

  

        req.body = {
            tableName: "HM_SubscriptionInvoice",
            filters: {
                InvoiceNo: InvoiceNo
            },
            data: {
                RecievedAmount:  ReceivedAmount,
                CGST:CGST,
                SGST:SGST,
                IGST:IGST,
                SubTotal:SubTotal,
                GrandTotal:GrandTotal,
                Status:Status,
                RefundProcessed:RefundProcessed
            }
        };

        await CommonUpdateCall(req, res, next);

        res.send({
            success: true,
            message: "Payment updated successfully"
        });

    } catch (error) {
        res.status(500).send({
            success: false,
            message: error.message
        });
    }
}

async function deleteSubscriptionPayment(req, res, next) {
    try {
        req.body.tableName = "Subscription_Payment";
        const data = await CommonDeleteCall(req, res, next);
        res.send({ success: true, data });
    } catch (error) {
        res.status(500).send({ success: false, message: error.message });
    }
}

async function getPackage_Feature_Comparison(req, res, next) {
    try {
        req.body.tableName = "Package_Feature_Comparison";
        req.body.filters = {};

        if (req.query.FeatureID) req.body.filters.FeatureID = req.query.FeatureID;

        const data = await CommonReadWithFilters(req, res, next);

        res.send({ success: true, data });

    } catch (error) {
        res.status(500).send({ success: false, message: error.message });
    }
}
async function getPackageComparison(req, res, next) {
    try {
        req.body.tableName = "Package_Feature_Comparison";
        req.body.filters = {};

        const sPackage = req.query.Package;

        // Validate package column
        if (!/^Package([1-9]|10)$/.test(sPackage || "")) {
            return res.status(400).send({
                success: false,
                message: "Please provide a valid Package (Package1 to Package10)"
            });
        }

        const data = await CommonReadWithFilters(req, res, next);

        // Return Application and requested Package column only
        const result = (data || [])
            .map(item => ({
                Application: item.Application,
                FeatureID: item.FeatureID,
                [sPackage]: item[sPackage]
            }));

        res.send({
            success: true,
            data: result
        });

    } catch (error) {
        res.status(500).send({
            success: false,
            message: error.message
        });
    }
}
async function  SubscriptionInvoiceDetails(req, res, next) {

    try {

        const {
            InvoiceNo,
            InvoiceHeader,
            InvoiceItems
        } = req.body.data;

        // VALIDATION

        if (!InvoiceNo || !InvoiceHeader || !Array.isArray(InvoiceItems)) {

            return res.status(400).send({
                success: false,
                message: "Invalid invoice payload."
            });

        }

        // 1. UPDATE INVOICE HEADER

        req.body.tableName = "HM_SubscriptionInvoice";

        req.body.data = [
            {
                data: InvoiceHeader,
                filters: {
                    InvoiceNo: InvoiceNo
                }
            }
        ];

        await CommounMultipalUpdate(req, res, next);


        // 2. SEPARATE EXISTING AND NEW ITEMS

        const aExistingItems = InvoiceItems.filter(
            oItem => oItem.ItemID || oItem.ID
        );

        const aNewItems = InvoiceItems.filter(
            oItem => !oItem.ItemID && !oItem.ID
        );


        // 3. UPDATE EXISTING INVOICE ITEMS

        if (aExistingItems.length > 0) {

            req.body.tableName = "HM_SubscriptionInvoiceItems";

            req.body.data = aExistingItems.map(oItem => {

               const oData = { ...oItem };

const sItemID = oData.ItemID || oData.ID;

delete oData.ItemID;
delete oData.ID;
delete oData.IndexNo;
delete oData.UnitText;
delete oData.DiscountAmount ;

 // Remove this column

return {
    data: {
        ...oData,
        InvoiceNo: InvoiceNo
    },
    filters: {
        ItemID: sItemID,
        InvoiceNo: InvoiceNo
    }
};

            });

            await CommounMultipalUpdate(req, res, next);

        }


        // 4. INSERT NEW INVOICE ITEMS

      if (aNewItems.length > 0) {

    req.body.tableName = "HM_SubscriptionInvoiceItems";

    req.body.data = aNewItems.map((oItem) => {

        const oData = { ...oItem };

        oData.ItemID = randomUUID();

        delete oData.ID;
        delete oData.IndexNo;
        delete oData.UnitText;
        delete oData.DiscountAmount ;

        oData.InvoiceNo = InvoiceNo;
        return oData;
    });

    await CommonCreateCall(req, res, next);
}


        // SUCCESS RESPONSE

        return res.status(200).send({

            success: true,


            message: "Invoice updated successfully."

        });

    } catch (error) {

        console.error(
            "SubscriptionInvoiceDetails Error:",
            error
        );

        return res.status(500).send({

            success: false,

            message: error.message ||
                "Unable to update invoice."

        });

    }

}




async function PutPackageComparison(req, res, next) {
    try {
        const { Package, data: aData } = req.body;

        // Validate package column
        if (!/^Package([1-9]|10)$/.test(Package || "")) {
            return res.status(400).send({
                success: false,
                message: "Please provide a valid Package (Package1 to Package10)"
            });
        }

        // Validate data array
        if (!Array.isArray(aData) || aData.length === 0) {
            return res.status(400).send({
                success: false,
                message: "Please provide FeatureID and Value records"
            });
        }

        // Validate all records
        for (const item of aData) {

            if (!item.FeatureID) {
                return res.status(400).send({
                    success: false,
                    message: "FeatureID is required"
                });
            }

            if (![0, 1].includes(Number(item.Value))) {
                return res.status(400).send({
                    success: false,
                    message: "Value must be 0 or 1"
                });
            }
        }

        // Prepare multiple update records
        req.body.tableName = "Package_Feature_Comparison";

        req.body.data = aData.map(item => ({
            data: {
                [Package]: Number(item.Value)
            },
            filters: {
                FeatureID: item.FeatureID
            }
        }));

        // Call existing common multiple update
        const result = await CommounMultipalUpdate(req, res, next);

        return res.status(200).send({
            success: true,
            message: `${Package} updated successfully`,
            data: result.results
        });

    } catch (error) {
        return res.status(error.status || 500).send({
            success: false,
            message: error.message || "Technical error"
        });
    }
}




exports.Subscription = {
    getSubscription,
    postSubscription,
    putSubscription,
    deleteSubscription,
    getPackage,
    postPackage,
    putPackage,
    deletePackage,
    getSubscriptionPayment,
    postSubscriptionPayment,
    putSubscriptionPayment,
    deleteSubscriptionPayment,
    getPackage_Feature_Comparison,
    getPackageComparison,
    PutPackageComparison,
    getSubscriptionBookNow,
    SubscriptionHistory,
    SubscriptionInvoice,
    getSubscriptionInvoice,
    getSubscriptionInvoiceDetails,
    DeleteSubscriptionInvoiceItem,
    SubscriptionInvoiceDetails,
	postSubscriptionInvoicePayment,
    SubscriptionInvoiceEmail
};
