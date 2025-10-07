class Candidate {
  constructor(name, birthday, registration, address, phoneNumber, email, disqualifyReason) {
    this.name = name;
    this.birthday = birthday;
    this.registration = registration;
    this.address = address;
    this.phoneNumber = phoneNumber;
    this.email = email
    this.disqualifyReason = disqualifyReason;
  }
}


var candidatesList = [];
const apiToken = "XXXXXX";
const companyId = "XXXXXX";


/**
 * Main pipeline
 * -------------
 * Processes each candidate fully in one pass:
 * 1) Create candidate
 * 2) Add missing fields (like birthday)
 * 3) Disqualify if necessary
 * 
 * This ensures each candidate is fully processed before moving to the next, 
 * keeping the workflow clean and predictable.
 */
function main() {
    readFromCSV();
    candidatesList.forEach(candidateData => {
        
        //Step 1: Create candidate
        const candidateId = createCandidate(candidateData);

        if (!candidateId) return; 

        candidateData.Id = candidateId;

        // Step 2: Add missing fields
        setCandidateFields(candidateData);

        // Step 3: Set disqualify if needed
    
        disqualifyCandidate(candidateData);
    
    });
}

//The function reads from CSV and stores candiates to candidatesList
function readFromCSV(){
    var sheet = SpreadsheetApp.getActiveSheet();
    var data = sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).getValues();
    
    for(let i = 0; i < data.length; i++) { 
        var row = data[i];
        
        var name = row[0] + " " + row[1];
        var birthdayString = row[2];
        var registrationString = row[3];
        var address = row[4];
        var phoneNumber = row[5];
        var email = row[6];
        var disqualifyReason = row[7];
        
        var birthday = parseDate(birthdayString);
        var registration = parseDate(registrationString);

        candidatesList.push(new Candidate(name, birthday, registration, address, phoneNumber, email, disqualifyReason));
    }
    return candidatesList;
}



//The function parses DD.MM.YYYY to YYYY-MM-DD
function parseDate(dateString){
    var parts = dateString.split('.')
    return parts[2] + "-" + parts[1] + "-" + parts[0];
}


/** 
 * Step 1: Create Candidate
 * -----------------------
 * This function loops through the candidate list and creates a new candidate in Recruitee
 * using the default attributes: name, email(s), phone number(s), and offer ID.
 * After creation, the new candidate ID is saved back to the local candidate object.
 */
function createCandidate(data){
    
    const candidate = {
        offer_id: 1234567,
        candidate:
        {
            name: data.name,
            emails: [data.email],
            phones: [data.phoneNumber],
        }
    }

    const url = `https://api.recruitee.com/c/${companyId}/candidates`;

    const options = {
            method: "post",
            contentType: "application/json",
            headers: {
                Authorization: `Bearer ${apiToken}`
            },
            payload: JSON.stringify(candidate),
            muteHttpExceptions: true
        };
    const response = UrlFetchApp.fetch(url, options);
    const body = response.getContentText();
    const json = JSON.parse(body);
    const candidateId = json?.candidate?.id;

    return candidateId;

}


/**
 * Step 2: Set Candidate Fields
 * ----------------------------
 * After a candidate has been created, this function adds additional fields that are 
 * not part of the default attributes. For example, 'birthday', 'Address', and 
 * 'Registration Date'. Each field is sent individually to the Recruitee API.
 */
function setCandidateFields(data){
    if (!data.id) return;

    const url = `https://api.recruitee.com/c/${companyId}/custom_fields/candidates/${data.id}/fields`;
    const fields = [
        { kind: "date_of_birth", values: [{ date: data.birthday }] },
        { name: "Address", kind: "single_line", values: [{ text: data.address }] },
        { name: "Registration Date", kind: "date", values: [{ date: data.registration }] }
    ];

    fields.forEach(field => {
        const options = {
            method: "POST",
            contentType: "application/json",
            headers: { Authorization: `Bearer ${apiToken}` },
            payload: JSON.stringify({ field }),
            muteHttpExceptions: true
        };
        UrlFetchApp.fetch(url, options);
    });
}



/**
 * Step 3: Disqualify Candidate
 * ----------------------------
 * This function sends a request to the Recruitee disqualify API with
 * the candidate ID and the disqualify reason ID.
 */
function disqualifyCandidate(data){

    const url = `https://api.recruitee.com/c/${companyId}/bulk/candidates/disqualify`;

    const payload = {
        disqualify_reason_id: data.disqualifyId,
        candidates: [data.Id],
        offer_id: 1234567
    };

    const options = {
        method: 'PATCH',
        contentType: 'application/json',
        headers: {
            Authorization: `Bearer ${apiToken}`
        },
        payload: JSON.stringify(payload),
        muteHttpExceptions: true
    };
    UrlFetchApp.fetch(url, options);
}
