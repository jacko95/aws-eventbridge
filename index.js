const { EventBridgeClient, PutRuleCommand, PutTargetsCommand } = require("@aws-sdk/client-eventbridge");
const { LambdaClient, AddPermissionCommand } = require("@aws-sdk/client-lambda");
const { SchedulerClient, CreateScheduleCommand, UpdateScheduleCommand, DeleteScheduleCommand } = require("@aws-sdk/client-scheduler");
require('dotenv').config();

const eventBridgeClient = new EventBridgeClient({
    region: 'eu-central-1',
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_KEY,
    signatureVersion: 'v4',
});

const schedulerClient = new SchedulerClient({
    region: 'eu-central-1',
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_KEY,
    signatureVersion: 'v4',
});

const lambdaClient = new LambdaClient({
    region: 'eu-central-1',
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_KEY,
    signatureVersion: 'v4',
});

async function addLambdaPermission(ruleName) {
  const params = {
    FunctionName: 'api-reminder-request',
    StatementId: `EventBridgeAccess-${ruleName}`,
    Action: 'lambda:InvokeFunction',
    Principal: 'events.amazonaws.com',
    SourceArn: `arn:aws:events:eu-central-1:1111111111:rule/${ruleName}`,
  };
  await lambdaClient.send(new AddPermissionCommand(params));
}
// await addLambdaPermission(ruleName);

async function scheduleLambdaEventBridgeRuleInvocation(event) {
    const appointmentTime = new Date("2025-04-10T01:59:00Z");
    const reminderTime = new Date(appointmentTime.getTime() - 30 * 60000); // 30 minuti prima

    const ruleName = `ReminderRule-${Date.now()}`;


    const ruleParams = {
        Name: ruleName,
        ScheduleExpression: `cron(${reminderTime.getUTCMinutes()} ${reminderTime.getUTCHours()} ${reminderTime.getUTCDate()} ${reminderTime.getUTCMonth() + 1} ? ${reminderTime.getUTCFullYear()})`,
        State: 'ENABLED'
    };

    // Crea la regola
    await eventBridgeClient.send(new PutRuleCommand(ruleParams));
    console.log(`Regola creata: ${ruleName}`);

    const targetParams = {
        Rule: ruleName,
        Targets: [
            {
                Id: '1',
                Arn: process.env.LAMBDA_ARN,
                Input: JSON.stringify({
                    appointment_time: appointmentTime.toISOString(),
                    reminder_time: reminderTime.toISOString(),
                    // "email": "kkkkkk@gmail.com",
                    // "title": "Test evecrist",
                    // "body": "Test description cristoforo",
                })
            }
        ],
    };

    // Imposta il target per la regola
    await eventBridgeClient.send(new PutTargetsCommand(targetParams));
    console.log(`Target impostato per la regola ${ruleName}`);

    // const params = {
    //     Name: ruleName
    // };
    // await eventBridge.removeTargets({
    //     Rule: ruleName,
    //     Ids: ['1']
    // }).promise();  // Rimuovi il target della regola
    //
    // await eventBridge.deleteRule(params).promise();  // Cancella la regola

    // const result = await eventBridge.listRules().promise();
    // console.log(result);

    return {
        statusCode: 200,
        body: JSON.stringify('Reminder scheduled')
    };
}

// scheduleLambdaEventBridgeRuleInvocation({}).then(response => {
//     console.log(response);
// }).catch(err => {
//     console.error("Errore nello scheduling:", err);
// });

async function schedulerLambdaInvocation() {
    const appointmentTime = new Date("2025-04-15T02:39:00Z");
    const reminderTime = new Date(appointmentTime.getTime() - 30 * 60000);

    // Genera un nome univoco per lo scheduler
    const scheduleName = `auto-delete-schedule-${Date.now()}`;

    // 1. Crea lo scheduler
    const createParams = {
        Name: scheduleName,
        FlexibleTimeWindow: { Mode: "OFF" },
        ScheduleExpression: `at(${reminderTime.toISOString().split('.')[0]})`,
        Target: {
            Arn: process.env.LAMBDA_ARN,
            RoleArn: process.env.SCHEDULER_ROLE_ARN,
            Input: JSON.stringify({
                appointment_time: appointmentTime.toISOString(),
                reminder_time: reminderTime.toISOString(),
                email: "aaaaaaa@gmail.com",
                title: "uuuuuuuuu",
                body: "jjjjjjjjjjj",
                // scheduleName: scheduleName // Passa il nome per l'auto-eliminazione
            })
        },
        ActionAfterCompletion: "DELETE" // Auto-eliminazione dopo l'esecuzione
    };

    try {
        // 2. Crea lo scheduler
        await schedulerClient.send(new CreateScheduleCommand(createParams));
        console.log("Scheduler creato:", scheduleName);

        return {
            statusCode: 200,
            body: JSON.stringify({
                message: 'Schedulazione creata',
                scheduleName: scheduleName
            })
        };
    } catch (error) {
        console.error("Errore creazione scheduler:", error);
        throw error;
    }
}

// schedulerLambdaInvocation().then(console.log).catch(console.error);

async function deleteSchedule() {
  try {
    await schedulerClient.send(
      new DeleteScheduleCommand({
        Name: 'auto-delete-schedule-175454545454', // Nome specifico SENZA il gruppo "default/"
        // GroupName: 'default' // Opzionale se usi gruppi
      })
    );
    console.log('Scheduler cancellato come la tua dignità');
  } catch (error) {
    console.error('Errore nella cancellazione:', error);
  }
}

deleteSchedule();

async function updateFullSchedule() {
    const appointmentTime = new Date("2025-04-17T02:39:00Z");
    const reminderTime = new Date(appointmentTime.getTime() - 30 * 60000);

    const newParams = {
        Name: 'auto-delete-schedule-1744408843270',
        ScheduleExpressionTimezone: 'UTC', // Cambiato timezone
        FlexibleTimeWindow: { Mode: "OFF" },
        ScheduleExpression: `at(${reminderTime.toISOString().split('.')[0]})`,
        // ScheduleExpression: 'cron(0 12 * * ? 2024)', // Cambiato a cron daily
        Target: {
            Arn: process.env.LAMBDA_ARN,
            RoleArn: process.env.SCHEDULER_ROLE_ARN,
            Input: JSON.stringify({
                appointment_time: appointmentTime.toISOString(),
                reminder_time: reminderTime.toISOString(),
                email: "aaaaaaaaaa@gmail.com",
                title: "uuuuuuuuu",
                body: "jjjjjjjjjjj",
                // scheduleName: scheduleName // Passa il nome per l'auto-eliminazione
            })
        },
        ActionAfterCompletion: "DELETE", // Auto-eliminazione dopo l'esecuzione
        Description: 'Scheduler modificato per coglioni'
    };

    try {
        await schedulerClient.send(new UpdateScheduleCommand(newParams));
        console.log('Scheduler modificato, pezzo di merda!');
    } catch (error) {
        console.error('Errore nella modifica:', error);
    }
}

// updateFullSchedule();