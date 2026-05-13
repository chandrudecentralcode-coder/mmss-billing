import datetime
import configparser
import os
import pathlib
import logging
from collections import defaultdict

_ROOT = pathlib.Path(__file__).resolve().parent.parent

# ReportLab imports
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from reportlab.lib.enums import TA_RIGHT, TA_LEFT, TA_CENTER
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

# External libraries
# Ensure 'num2words' and 'openpyxl' are installed: pip install num2words openpyxl
from num2words import num2words
import openpyxl

# Configure logging for PDF operations
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# --- FONT REGISTRATION (unchanged from previous version) ---
PDF_FONT_NAME = 'Helvetica'

try:
    font_file_paths = {
        'Arial': "C:\\Windows\\Fonts\\Arial.ttf",
        'Arial-Bold': "C:\\Windows\\Fonts\\Arialbd.ttf",
        'Arial-Italic': "C:\\Windows\\Fonts\\Ariali.ttf",
        'Arial-BoldItalic': "C:\\Windows\\Fonts\\Arialbi.ttf",
        'DejaVuSans': 'DejaVuSans.ttf',
        'DejaVuSans-Bold': 'DejaVuSans-Bold.ttf',
        'DejaVuSans-Oblique': 'DejaVuSans-Oblique.ttf',
        'DejaVuSans-BoldOblique': 'DejaVuSans-BoldOblique.ttf'
    }

    if (os.path.exists(font_file_paths['Arial']) and
            os.path.exists(font_file_paths['Arial-Bold']) and
            os.path.exists(font_file_paths['Arial-Italic']) and
            os.path.exists(font_file_paths['Arial-BoldItalic'])):

        pdfmetrics.registerFont(TTFont('Arial', font_file_paths['Arial']))
        pdfmetrics.registerFont(TTFont('Arial-Bold', font_file_paths['Arial-Bold']))
        pdfmetrics.registerFont(TTFont('Arial-Italic', font_file_paths['Arial-Italic']))
        pdfmetrics.registerFont(TTFont('Arial-BoldItalic', font_file_paths['Arial-BoldItalic']))

        pdfmetrics.registerFontFamily(
            'Arial',
            normal='Arial',
            bold='Arial-Bold',
            italic='Arial-Italic',
            boldItalic='Arial-BoldItalic'
        )
        PDF_FONT_NAME = 'Arial'
        logger.info(f"Registered Arial font family.")

    else:
        logger.warning(f"Arial font family files not fully found. Attempting DejaVuSans.")

    if PDF_FONT_NAME == 'Helvetica':
        if (os.path.exists(font_file_paths['DejaVuSans']) and
                os.path.exists(font_file_paths['DejaVuSans-Bold']) and
                os.path.exists(font_file_paths['DejaVuSans-Oblique']) and
                os.path.exists(font_file_paths['DejaVuSans-BoldOblique'])):

            pdfmetrics.registerFont(TTFont('DejaVuSans', font_file_paths['DejaVuSans']))
            pdfmetrics.registerFont(TTFont('DejaVuSans-Bold', font_file_paths['DejaVuSans-Bold']))
            pdfmetrics.registerFont(TTFont('DejaVuSans-Oblique', font_file_paths['DejaVuSans-Oblique']))
            pdfmetrics.registerFont(TTFont('DejaVuSans-BoldOblique', font_file_paths['DejaVuSans-BoldOblique']))

            pdfmetrics.registerFontFamily(
                'DejaVuSans',
                normal='DejaVuSans',
                bold='DejaVuSans-Bold',
                italic='DejaVuSans-Oblique',
                boldItalic='DejaVuSans-BoldOblique'
            )
            PDF_FONT_NAME = 'DejaVuSans'
            logger.info(f"Registered DejaVuSans font family.")
        else:
            logger.warning(f"DejaVuSans font family files not found. Falling back to Helvetica.")

except Exception as e:
    logger.error(f"Critical error during font registration: {e}. Falling back to Helvetica.")
finally:
    if PDF_FONT_NAME == 'Helvetica':
        logger.warning("No custom fonts registered. Using default Helvetica.")
# --- END FONT REGISTRATION ---


# Load company info from config.ini
config = configparser.ConfigParser()
config_file_path = str(_ROOT / 'config.ini')
if os.path.exists(config_file_path):
    config.read(config_file_path)
    company_info = config['Company Info']
else:
    logger.error(f"Config file not found at {config_file_path}. Please create it.")
    company_info = {}


def num_to_words_indian_rupees(num):
    """Converts a number to Indian Rupees words format."""
    try:
        total_paise = int(round(num * 100))
        integer_part = total_paise // 100
        decimal_part = total_paise % 100

        words = num2words(integer_part, lang='en_IN').replace('-', ' ').title() + " Rupees"
        if decimal_part > 0:
            words += " and " + num2words(decimal_part, lang='en_IN').replace('-', ' ').title() + " Paisa"
        words += " Only."
        return words
    except Exception as e:
        logger.error(f"Error converting number to words: {e}")
        return "AMOUNT IN WORDS ERROR"


def _calculate_gst_summary(cart_items):
    """
    Calculates the GST summary by HSN/SAC and GST rate.
    Returns sorted summary, overall total GST, overall CGST, and overall SGST.
    """
    summary = defaultdict(lambda: {'taxable_value': 0.0, 'total_gst_amount': 0.0})
    overall_total_gst = 0.0
    overall_cgst = 0.0
    overall_sgst = 0.0

    for item in cart_items:
        name, hsn, qty, rate, gst = item
        taxable_value_item = qty * rate
        gst_amount_item = taxable_value_item * (gst / 100)

        cgst_amount_item = gst_amount_item / 2
        sgst_amount_item = gst_amount_item / 2

        summary[(hsn, gst)]['taxable_value'] += taxable_value_item
        summary[(hsn, gst)]['total_gst_amount'] += gst_amount_item

        overall_total_gst += gst_amount_item
        overall_cgst += cgst_amount_item
        overall_sgst += sgst_amount_item

    sorted_summary = sorted(summary.items(), key=lambda x: (x[0][0], x[0][1]))

    return sorted_summary, overall_total_gst, overall_cgst, overall_sgst


def save_sales_to_excel(bill_id, customer_name, cart_items, bill_date_str,
                        total_taxable_value, total_gst_amount, total_cgst_amount, total_sgst_amount, final_grand_total):
    """
    Saves a single bill's sales data to an Excel file.
    It appends data to an existing file or creates a new one.
    """
    excel_dir = str(_ROOT / "sales_reports")
    os.makedirs(excel_dir, exist_ok=True)
    excel_filename = os.path.join(excel_dir, "Sales_Report.xlsx")

    # Define headers for the sales data
    headers = [
        "Bill ID", "Bill Date", "Customer Name", "Product Name", "HSN/SAC",
        "Quantity", "Rate", "GST %", "Taxable Value (Item)", "CGST Amount (Item)",
        "SGST Amount (Item)", "GST Amount (Item)", "Item Total (After Tax)"
    ]

    # Overall bill summary headers
    summary_headers = [
        "Bill ID", "Bill Date", "Customer Name", "Total Taxable Value",
        "Total CGST Amount", "Total SGST Amount", "Total GST Amount", "Final Grand Total"
    ]

    # Check if the Excel file exists, if not, create it with headers
    if not os.path.exists(excel_filename):
        workbook = openpyxl.Workbook()
        # Sheet for detailed item-wise sales
        sheet_items = workbook.active
        sheet_items.title = "Detailed Sales"
        sheet_items.append(headers)

        # Sheet for overall bill summary
        sheet_summary = workbook.create_sheet("Bill Summary")
        sheet_summary.append(summary_headers)
    else:
        workbook = openpyxl.load_workbook(excel_filename)
        # Ensure sheets exist, create if not (e.g., if an old file is opened)
        if "Detailed Sales" not in workbook.sheetnames:
            sheet_items = workbook.create_sheet("Detailed Sales")
            sheet_items.append(headers)
        else:
            sheet_items = workbook["Detailed Sales"]

        if "Bill Summary" not in workbook.sheetnames:
            sheet_summary = workbook.create_sheet("Bill Summary")
            sheet_summary.append(summary_headers)
        else:
            sheet_summary = workbook["Bill Summary"]

    # Append data to the detailed sales sheet
    for item in cart_items:
        name, hsn, qty, rate, gst = item
        taxable_value_item = qty * rate
        gst_amount_item = taxable_value_item * (gst / 100)
        item_total_after_tax = taxable_value_item + gst_amount_item

        row_data = [
            bill_id,  # Use the formatted bill_id
            bill_date_str,
            customer_name,
            name,
            hsn,
            qty,
            rate,
            gst,
            round(taxable_value_item, 2),
            round(gst_amount_item, 2),
            round(item_total_after_tax, 2)
        ]
        sheet_items.append(row_data)

    # Append data to the bill summary sheet (one row per bill)
    summary_row_data = [
        bill_id,  # Use the formatted bill_id
        bill_date_str,
        customer_name,
        round(total_taxable_value, 2),
        round(total_cgst_amount, 2),  # New: Total CGST Amount
        round(total_sgst_amount, 2),  # New: Total SGST Amount
        round(total_gst_amount, 2),
        round(final_grand_total, 2)
    ]
    sheet_summary.append(summary_row_data)

    try:
        workbook.save(excel_filename)
        logger.info(f"Sales data saved to Excel: {excel_filename}")
        return True
    except Exception as e:
        logger.error(f"Error saving sales data to Excel: {e}")
        return False


def generate_pdf_bill(bill_id, customer_name, cart_items, total_amount_before_tax, total_tax, bill_date_str=None, fy_bill_number=None):
    """
    Generates a PDF bill and saves sales data to Excel.
    Uses fy_bill_number for the visible bill number if provided, otherwise falls back to bill_id.
    """
    if not company_info:
        logger.error("Company information not loaded. Cannot generate PDF.")
        return None

    display_num = fy_bill_number if fy_bill_number is not None else bill_id
    try:
        formatted_bill_id = f"{int(display_num):03d}"
    except ValueError:
        logger.warning(f"Bill number '{display_num}' could not be formatted. Using as-is.")
        formatted_bill_id = str(display_num)

    pdf_output_dir = str(_ROOT / "bills")
    os.makedirs(pdf_output_dir, exist_ok=True)
    # Use formatted_bill_id in the filename
    pdf_filename = os.path.join(pdf_output_dir,
                                f"bill_{formatted_bill_id}_{customer_name.replace(' ', '_').replace('.', '').replace(',', '')}.pdf")

    # Optimized margins and styles for single page (unchanged from previous version)
    doc = SimpleDocTemplate(pdf_filename, pagesize=A4,
                            rightMargin=40, leftMargin=40,
                            topMargin=40, bottomMargin=40)
    styles = getSampleStyleSheet()

    company_name_style = ParagraphStyle(name='CompanyName', parent=styles['h1'], fontSize=16, leading=18,
                                        alignment=TA_CENTER, fontName=PDF_FONT_NAME, bold=1)
    address_style = ParagraphStyle(name='Address', parent=styles['Normal'], fontSize=9, leading=10, alignment=TA_CENTER,
                                   fontName=PDF_FONT_NAME)
    gstin_phone_style = ParagraphStyle(name='GSTINPhone', parent=styles['Normal'], fontSize=8, leading=9,
                                       alignment=TA_CENTER, fontName=PDF_FONT_NAME)
    bill_title_style = ParagraphStyle(name='BillTitle', parent=styles['h2'], fontSize=12, leading=14,
                                      alignment=TA_CENTER, fontName=PDF_FONT_NAME, bold=1, spaceAfter=8)
    normal_left_bold_style = ParagraphStyle(name='NormalLeftBold', parent=styles['Normal'], fontName=PDF_FONT_NAME,
                                            bold=1, fontSize=9, leading=11, alignment=TA_LEFT)
    normal_left_style = ParagraphStyle(name='NormalLeft', parent=styles['Normal'], fontSize=9, leading=11,
                                       alignment=TA_LEFT, fontName=PDF_FONT_NAME)
    normal_right_bold_style = ParagraphStyle(name='NormalRightBold', parent=styles['Normal'], fontName=PDF_FONT_NAME,
                                             bold=1, fontSize=9, leading=11, alignment=TA_RIGHT)
    normal_right_style = ParagraphStyle(name='NormalRight', parent=styles['Normal'], fontSize=9, leading=11,
                                        alignment=TA_RIGHT, fontName=PDF_FONT_NAME)
    amount_in_words_style = ParagraphStyle(name='AmountInWords', parent=styles['Normal'], fontName=PDF_FONT_NAME,
                                           bold=1, italic=1, fontSize=9, leading=11, alignment=TA_LEFT)
    thank_you_style = ParagraphStyle(name='ThankYouMessage', parent=styles['Italic'], fontSize=8, leading=10,
                                     alignment=TA_CENTER, spaceBefore=8, fontName=PDF_FONT_NAME)
    gst_summary_header_style = ParagraphStyle(name='GstSummaryHeader', parent=styles['Normal'], fontName=PDF_FONT_NAME,
                                              bold=1, fontSize=8, alignment=TA_CENTER, leading=10)
    gst_summary_cell_style_center = ParagraphStyle(name='GstSummaryCellCenter', parent=styles['Normal'],
                                                   fontName=PDF_FONT_NAME, fontSize=8, alignment=TA_CENTER, leading=10)
    gst_summary_cell_style_right = ParagraphStyle(name='GstSummaryCellRight', parent=styles['Normal'],
                                                  fontName=PDF_FONT_NAME, fontSize=8, alignment=TA_RIGHT, leading=10)
    gst_summary_total_style_right_bold = ParagraphStyle(name='GstSummaryTotalRightBold', parent=styles['Normal'],
                                                        fontName=PDF_FONT_NAME, bold=1, fontSize=8, alignment=TA_RIGHT,
                                                        leading=10)
    declaration_style = ParagraphStyle(name='Declaration', parent=styles['Italic'], fontSize=7, leading=9,
                                       alignment=TA_CENTER, spaceBefore=3, fontName=PDF_FONT_NAME)
    final_amount_in_words_style = ParagraphStyle(name='FinalAmountInWords', parent=styles['Normal'],
                                                 fontName=PDF_FONT_NAME, bold=1, fontSize=9, leading=11,
                                                 alignment=TA_LEFT, spaceBefore=8)

    elements = []

    # Header
    elements.append(Paragraph(company_info.get('Name', 'YOUR STORE NAME'), company_name_style))
    elements.append(Paragraph(company_info.get('Address1', 'Address Line 1'), address_style))
    elements.append(Paragraph(company_info.get('Address2', 'Address Line 2'), address_style))
    elements.append(Paragraph(f"Cell: {company_info.get('Phone', 'N/A')} | GSTIN: {company_info.get('GSTIN', 'N/A')}",
                              gstin_phone_style))
    elements.append(Spacer(1, 0.1 * inch))

    # Decorative Line
    elements.append(Paragraph('<hr width="100%" color="#666666"/>', styles['Normal']))
    elements.append(Spacer(1, 0.05 * inch))

    elements.append(Paragraph("TAX INVOICE", bill_title_style))
    elements.append(Spacer(1, 0.05 * inch))

    # Bill Info - Use a table for better alignment of Bill No, Date, Customer
    current_bill_date_str = bill_date_str if bill_date_str else datetime.datetime.now().strftime('%d-%m-%Y %H:%M:%S')
    bill_info_data = [
        # Use formatted_bill_id here
        [Paragraph(f"<b>Bill No.:</b> {formatted_bill_id}", normal_left_bold_style),
         Paragraph(f"<b>Date:</b> {current_bill_date_str}", normal_right_bold_style)],
        [Paragraph(f"<b>To M/s:</b> {customer_name or 'Customer'} ", normal_left_bold_style), '']
    ]
    bill_info_table = Table(bill_info_data, colWidths=[3 * inch, 2.5 * inch])
    bill_info_table.setStyle(TableStyle([
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
    ]))
    elements.append(bill_info_table)
    elements.append(Spacer(1, 0.1 * inch))

    # Table Data (Cart Items)
    data = [["S.No", "Particulars", "HSN/SAC", "Qty", "Rate", "GST%", "Amount"]]

    for i, item in enumerate(cart_items, start=1):
        name, hsn, qty, rate, gst = item
        amt_before_tax_per_item = qty * rate
        tax_per_item = amt_before_tax_per_item * (gst / 100)
        item_total_after_tax = amt_before_tax_per_item + tax_per_item

        data.append([
            str(i),
            Paragraph(name, normal_left_style),
            str(hsn),
            str(qty),
            f"{rate:.2f}",
            f"{gst}%",
            f"{item_total_after_tax:.2f}"
        ])

    table = Table(data, colWidths=[0.5 * inch, 2 * inch, 0.7 * inch, 0.5 * inch, 0.7 * inch, 0.7 * inch, 1 * inch])
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#ADD8E6')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.black),
        ('ALIGN', (0, 0), (0, -1), 'CENTER'),
        ('ALIGN', (2, 0), (3, -1), 'CENTER'),
        ('ALIGN', (5, 0), (5, -1), 'CENTER'),
        ('ALIGN', (1, 0), (1, -1), 'LEFT'),
        ('ALIGN', (4, 0), (4, -1), 'RIGHT'),
        ('ALIGN', (6, 0), (6, -1), 'RIGHT'),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('FONTNAME', (0, 0), (-1, 0), PDF_FONT_NAME, 1),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 4),
        ('TOPPADDING', (0, 0), (-1, 0), 4),
        ('BACKGROUND', (0, 1), (-1, -1), colors.white),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#CCCCCC')),
        ('FONTSIZE', (0, 0), (-1, -1), 8),
        ('LEFTPADDING', (1, 0), (1, -1), 3),
        ('RIGHTPADDING', (4, 0), (4, -1), 3),
        ('RIGHTPADDING', (6, 0), (6, -1), 3)
    ]))
    elements.append(table)
    elements.append(Spacer(1, 0.1 * inch))

    # --- GST Summary Table ---
    gst_summary_data, overall_total_gst_calculated, overall_cgst_calculated, overall_sgst_calculated = _calculate_gst_summary(
        cart_items)

    gst_summary_table_data = [
        [Paragraph("HSN/SAC", gst_summary_header_style),
         Paragraph("Taxable Value", gst_summary_header_style),
         Paragraph("CGST", gst_summary_header_style),
         Paragraph("", gst_summary_header_style),
         Paragraph("SGST/UTGST", gst_summary_header_style),
         Paragraph("", gst_summary_header_style),
         Paragraph("Total Tax Amount", gst_summary_header_style)]
    ]
    gst_summary_table_data.append([
        "", "",
        Paragraph("Rate", gst_summary_header_style),
        Paragraph("Amount", gst_summary_header_style),
        Paragraph("Rate", gst_summary_header_style),
        Paragraph("Amount", gst_summary_header_style),
        ""
    ])

    total_taxable_value_summary = 0.0
    total_cgst_amount_summary = 0.0
    total_sgst_amount_summary = 0.0
    total_summary_tax_amount_overall = 0.0

    for (hsn, gst_rate), totals in gst_summary_data:
        taxable_value = totals['taxable_value']
        total_gst_amount_for_hsn = totals['total_gst_amount']

        cgst_rate = gst_rate / 2
        sgst_rate = gst_rate / 2
        cgst_amount = total_gst_amount_for_hsn / 2
        sgst_amount = total_gst_amount_for_hsn / 2

        total_taxable_value_summary += taxable_value
        total_cgst_amount_summary += cgst_amount
        total_sgst_amount_summary += sgst_amount
        total_summary_tax_amount_overall += total_gst_amount_for_hsn

        gst_summary_table_data.append([
            Paragraph(str(hsn), gst_summary_cell_style_center),
            Paragraph(f"{taxable_value:.2f}", gst_summary_cell_style_right),
            Paragraph(f"{cgst_rate:.1f}%", gst_summary_cell_style_center),
            Paragraph(f"{cgst_amount:.2f}", gst_summary_cell_style_right),
            Paragraph(f"{sgst_rate:.1f}%", gst_summary_cell_style_center),
            Paragraph(f"{sgst_amount:.2f}", gst_summary_cell_style_right),
            Paragraph(f"{total_gst_amount_for_hsn:.2f}", gst_summary_cell_style_right)
        ])

    gst_summary_table_data.append([
        Paragraph("Total", gst_summary_total_style_right_bold),
        Paragraph(f"{total_taxable_value_summary:.2f}", gst_summary_total_style_right_bold),
        "",
        Paragraph(f"{total_cgst_amount_summary:.2f}", gst_summary_total_style_right_bold),
        "",
        Paragraph(f"{total_sgst_amount_summary:.2f}", gst_summary_total_style_right_bold),
        Paragraph(f"{total_summary_tax_amount_overall:.2f}", gst_summary_total_style_right_bold)
    ])

    gst_summary_table = Table(gst_summary_table_data,
                              colWidths=[1 * inch, 1 * inch, 0.7 * inch, 0.9 * inch, 0.7 * inch, 0.9 * inch, 1 * inch])
    gst_summary_table.setStyle(TableStyle([
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#CCCCCC')),
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#E0FFFF')),
        ('BACKGROUND', (0, 1), (-1, 1), colors.HexColor('#F0FFFF')),
        ('SPAN', (2, 0), (3, 0)),
        ('SPAN', (4, 0), (5, 0)),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
        ('TOPPADDING', (0, 0), (-1, -1), 3),
        ('FONTSIZE', (0, 0), (-1, -1), 8),
        ('ALIGN', (0, 0), (-1, 1), 'CENTER'),
        ('ALIGN', (0, 2), (0, -1), 'CENTER'),
        ('ALIGN', (1, 2), (1, -1), 'RIGHT'),
        ('ALIGN', (2, 2), (2, -1), 'CENTER'),
        ('ALIGN', (3, 2), (3, -1), 'RIGHT'),
        ('ALIGN', (4, 2), (4, -1), 'CENTER'),
        ('ALIGN', (5, 2), (5, -1), 'RIGHT'),
        ('ALIGN', (6, 2), (6, -1), 'RIGHT'),
        ('BACKGROUND', (0, -1), (-1, -1), colors.HexColor('#ADD8E6')),
        ('TEXTCOLOR', (0, -1), (-1, -1), colors.black),
        ('ALIGN', (0, -1), (0, -1), 'RIGHT'),
    ]))

    elements.append(Paragraph("<b>Tax Summary:</b>", normal_left_bold_style))
    elements.append(Spacer(1, 0.05 * inch))
    elements.append(gst_summary_table)
    elements.append(Spacer(1, 0.1 * inch))

    elements.append(
        Paragraph(f"<b>Tax Amount (in words):</b> {num_to_words_indian_rupees(total_summary_tax_amount_overall)}",
                  amount_in_words_style))
    elements.append(Spacer(1, 0.1 * inch))

    # Final Totals Section
    elements.append(Paragraph("<b>Final Bill Totals:</b>", normal_left_bold_style))
    elements.append(Spacer(1, 0.05 * inch))

    final_grand_total_overall = total_taxable_value_summary + total_summary_tax_amount_overall

    totals_data = [
        [Paragraph("Subtotal (Taxable Value):", normal_right_style),
         Paragraph(f"\u20B9 {total_taxable_value_summary:.2f}", normal_right_style)],
        [Paragraph("Total CGST Amount:", normal_right_style),
         Paragraph(f"\u20B9 {total_cgst_amount_summary:.2f}", normal_right_style)],
        [Paragraph("Total SGST Amount:", normal_right_style),
         Paragraph(f"\u20B9 {total_sgst_amount_summary:.2f}", normal_right_style)],
        [Paragraph("Total GST Amount:", normal_right_style),
         Paragraph(f"\u20B9 {total_summary_tax_amount_overall:.2f}", normal_right_style)],
        [Paragraph("<b>GRAND TOTAL:</b>", normal_right_bold_style),
         Paragraph(f"<b>\u20B9 {final_grand_total_overall:.2f}</b>", normal_right_bold_style)]
    ]
    totals_table = Table(totals_data, colWidths=[4 * inch, 1.5 * inch])
    totals_table.setStyle(TableStyle([
        ('ALIGN', (0, 0), (-1, -1), 'RIGHT'),
        ('FONTNAME', (0, -1), (-1, -1), PDF_FONT_NAME, 1),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.lightgrey),
        ('BOTTOMPADDING', (0, -1), (-1, -1), 4),
        ('TOPPADDING', (0, 0), (-1, -1), 2),
        ('BOTTOMPADDING', (0, 0), (-1, -2), 2)
    ]))
    elements.append(totals_table)

    elements.append(Paragraph(
        f"<b>Total Amount in Words:</b><br/> {num_to_words_indian_rupees(final_grand_total_overall)}",
        final_amount_in_words_style
    ))

    elements.append(Spacer(1, 0.2 * inch))

    # Footer
    elements.append(Paragraph(f"<b>For {company_info.get('Name', 'Your Store Name')}</b>", normal_right_bold_style))
    elements.append(Spacer(1, 0.2 * inch))
    elements.append(Paragraph("Authorised Signature", normal_right_style))
    elements.append(Spacer(1, 0.1 * inch))
    elements.append(Paragraph('<hr width="100%" color="#666666"/>', styles['Normal']))
    elements.append(Paragraph("<i>Thank you for your business! Please visit us again.</i>", thank_you_style))

    # Declaration
    elements.append(Paragraph(
        "Declaration: This is a computer generated invoice and does not require signature.",
        declaration_style
    ))

    pdf_generated = False
    try:
        doc.build(elements)
        logger.info(f"PDF bill generated successfully: {pdf_filename}")
        pdf_generated = True
    except Exception as e:
        logger.error(f"Error building PDF: {e}")
        pdf_generated = False

    # Call Excel saving function after PDF generation attempt
    if pdf_generated:  # Only save to Excel if PDF was successfully generated
        save_sales_to_excel(
            bill_id=formatted_bill_id,  # Pass the formatted bill_id to Excel saving function
            customer_name=customer_name,
            cart_items=cart_items,
            bill_date_str=current_bill_date_str,  # Use the consistent date string
            total_taxable_value=total_taxable_value_summary,
            total_gst_amount=total_summary_tax_amount_overall,
            total_cgst_amount=total_cgst_amount_summary,  # Pass CGST summary
            total_sgst_amount=total_sgst_amount_summary,  # Pass SGST summary
            final_grand_total=final_grand_total_overall
        )

    return pdf_filename if pdf_generated else None
